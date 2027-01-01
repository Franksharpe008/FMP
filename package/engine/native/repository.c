// Frank Sharpe · FMP · MIT
// Read-only checks for a trusted local controller. Open fresh handles on every query.
#define NAPI_VERSION 8
#include <node_api.h>
#include <git2.h>
#include <string.h>
#include "reader.h"
#include <limits.h>

typedef struct { napi_env env; napi_value names; unsigned count; size_t bytes; } nameset;
static int entry(const char *name, unsigned flags, void *ctx) {
  nameset *v=ctx;
  if(!name)return -1;
  size_t len=strlen(name);
  int changed=flags&(GIT_STATUS_CONFLICTED|GIT_STATUS_INDEX_DELETED|GIT_STATUS_INDEX_RENAMED);
  v->bytes=fmp_inventory((const uint8_t*)name,len,v->count,v->bytes,changed);
  if(!v->bytes)return -1;
  napi_value value;
  if(napi_create_string_utf8(v->env,name,len,&value)!=napi_ok)return -1;
  return napi_set_element(v->env,v->names,v->count++,value)==napi_ok?0:-1;
}
static int argument(napi_env env,napi_value value,char *str,size_t capacity){
  size_t n=0;
  if(napi_get_value_string_utf8(env,value,NULL,0,&n)!=napi_ok || n>=capacity)return 0;
  return napi_get_value_string_utf8(env,value,str,capacity,&n)==napi_ok && strlen(str)==n;
}
#ifdef __APPLE__
#include <fcntl.h>
#include <unistd.h>
#include <sys/stat.h>
#include <CommonCrypto/CommonDigest.h>
#include <dispatch/dispatch.h>
#include <stdlib.h>
#include <stdatomic.h>
// Each lane uses a distinct output cell. Only the main thread touches N-API.
// All jobs complete before a result is considered. An invalid cell causes
// the existing, ordinary snapshot path to take over.
typedef struct { char name[512],hex[72]; int valid; } member;
typedef struct { member *items; size_t n,lanes; int dir; _Atomic size_t bytes; } batch;
static void scan(void *arg,size_t lane){
 batch *b=arg;
 const int dir=b->dir;
 char data[65536];
 unsigned char hash[CC_SHA256_DIGEST_LENGTH];
 int fd=-1;
 struct stat before,after;
 for(size_t i=lane;i<b->n;i+=b->lanes){
  char *name=b->items[i].name,*hex=b->items[i].hex;
  if(fstatat(dir,name,&before,AT_SYMLINK_NOFOLLOW)||!S_ISREG(before.st_mode)||before.st_size<0||
    (size_t)before.st_size>sizeof(data))goto reject;
  if(atomic_fetch_add_explicit(&b->bytes,(size_t)before.st_size,memory_order_relaxed)+(size_t)before.st_size>8388608)goto reject;
  fd=openat(dir,name,O_RDONLY|O_NOFOLLOW|O_CLOEXEC|O_NONBLOCK);
  if(fd<0)goto reject;
  size_t used=0;
  while(used<(size_t)before.st_size){
    ssize_t got=read(fd,data+used,before.st_size-used);
    if(got<=0)goto reject;
    used+=got;
  }
  if(fstat(fd,&after)||before.st_dev!=after.st_dev||before.st_ino!=after.st_ino||
     before.st_size!=after.st_size||before.st_mode!=after.st_mode||
     before.st_ctimespec.tv_sec!=after.st_ctimespec.tv_sec||
     before.st_ctimespec.tv_nsec!=after.st_ctimespec.tv_nsec)goto reject;
  close(fd);fd=-1;
  if(!CC_SHA256(data,(CC_LONG)used,hash))goto reject;
  b->items[i].valid=fmp_digest(hash,sizeof(hash),after.st_mode,(uint8_t*)hex,sizeof(b->items[i].hex));
 }
 return;
reject:
 if(fd>=0)close(fd);
}
static napi_value flat(napi_env env,const char *root,napi_value paths,int concurrent){
 uint32_t n;
 struct stat base,current;
 napi_value rows=NULL,v;
 if(napi_get_array_length(env,paths,&n)!=napi_ok)return NULL;
 int lanes=fmp_lanes(n,concurrent);
 if(!lanes)return NULL;
 batch b={.items=calloc(n?n:1,sizeof(member)),.n=n,.lanes=lanes,.dir=-1};
 atomic_init(&b.bytes,0);
 if(!b.items)return NULL;
 b.dir=open(root,O_RDONLY|O_DIRECTORY|O_CLOEXEC|O_NOFOLLOW);
 if(b.dir<0||fstat(b.dir,&base)||napi_create_array_with_length(env,n,&rows)!=napi_ok)goto reject;
 for(uint32_t i=0;i<n;i++){
  char *name=b.items[i].name;
  if(napi_get_element(env,paths,i,&v)!=napi_ok||!argument(env,v,name,sizeof(b.items[i].name))||
    !fmp_flat_name((uint8_t*)name,strlen(name)))goto reject;
 }
 if(b.lanes==1)scan(&b,0);
 else dispatch_apply_f(b.lanes,DISPATCH_APPLY_AUTO,&b,scan);
 for(uint32_t i=0;i<n;i++){
  if(!b.items[i].valid||napi_create_string_utf8(env,b.items[i].hex,NAPI_AUTO_LENGTH,&v)!=napi_ok||
     napi_set_element(env,rows,i,v)!=napi_ok)goto reject;
 }
 if(lstat(root,&current)||current.st_dev!=base.st_dev||current.st_ino!=base.st_ino)goto reject;
 free(b.items);close(b.dir);return rows;
reject:
 free(b.items);
 if(b.dir>=0)close(b.dir);
 return NULL;
}
#endif

typedef struct {
  napi_env env;
  napi_value args[3];
  char root[PATH_MAX];
  git_repository *repo;
  git_reference *ref;
} request;

int32_t fmp_io_open(uint8_t *handle){
  request *r=(request*)handle;
  if(git_repository_open_ext(&r->repo,r->root,GIT_REPOSITORY_OPEN_NO_SEARCH,NULL)<0||git_repository_is_bare(r->repo))return 0;
  const char *wd=git_repository_workdir(r->repo);
  size_t n=strlen(r->root);
  return wd&&strlen(wd)==n+1&&!memcmp(wd,r->root,n)&&wd[n]=='/';
}
int32_t fmp_io_head(uint8_t *handle){
  request *r=(request*)handle;
  return git_repository_head(&r->ref,r->repo)==0&&git_reference_is_branch(r->ref);
}
int32_t fmp_io_ancestor(uint8_t *handle){
  request *r=(request*)handle;
  char base[41];git_oid old;
  const git_oid *tip=git_reference_target(r->ref);
  return tip&&argument(r->env,r->args[2],base,sizeof(base))&&strlen(base)==40&&
    !git_oid_fromstr(&old,base)&&(git_oid_equal(tip,&old)||git_graph_descendant_of(r->repo,tip,&old)==1);
}
static napi_value query(napi_env env,napi_callback_info info){
  request r={.env=env};
  size_t n=3;
  char op[16],hex[GIT_OID_HEXSZ+1];
  const char *text=NULL;
  napi_value ret=NULL;
  if(napi_get_cb_info(env,info,&n,r.args,NULL,NULL)!=napi_ok||n<2||
     !argument(env,r.args[0],r.root,sizeof(r.root))||!argument(env,r.args[1],op,sizeof(op)))goto done;
  int mode=fmp_read((uint8_t*)&r,(uint8_t*)r.root,strlen(r.root),(uint8_t*)op,strlen(op),n);
  switch(mode){
    case 1:ret=r.args[0];break;
    case 2:{
      git_status_options opt;
      if(git_status_options_init(&opt,GIT_STATUS_OPTIONS_VERSION))break;
      opt.show=GIT_STATUS_SHOW_INDEX_AND_WORKDIR;
      opt.flags=GIT_STATUS_OPT_INCLUDE_UNTRACKED|GIT_STATUS_OPT_RECURSE_UNTRACKED_DIRS|GIT_STATUS_OPT_INCLUDE_UNMODIFIED;
      nameset set={.env=env};
      if(napi_create_array(env,&set.names)==napi_ok&&!git_status_foreach_ext(r.repo,&opt,entry,&set))ret=set.names;
      break;
    }
    case 3:if(git_reference_target(r.ref))text=git_oid_tostr(hex,sizeof(hex),git_reference_target(r.ref));break;
    case 4:if(git_branch_name(&text,r.ref))text=NULL;break;
    case 5:ret=r.args[2];break;
#ifdef __APPLE__
    case 6:case 7:ret=flat(env,r.root,r.args[2],mode==7);break;
#endif
  }
  if(text&&napi_create_string_utf8(env,text,NAPI_AUTO_LENGTH,&ret)!=napi_ok)ret=NULL;
done:
  git_reference_free(r.ref);
  git_repository_free(r.repo);
  if(!ret)napi_get_null(env,&ret);
  return ret;
}
static void close_library(void *unused){(void)unused;git_libgit2_shutdown();}
NAPI_MODULE_INIT(){
  if(git_libgit2_init()<0 || napi_add_env_cleanup_hook(env,close_library,NULL)!=napi_ok ||
     napi_create_function(env,"query",NAPI_AUTO_LENGTH,query,NULL,&exports)!=napi_ok){
    napi_throw_error(env,NULL,"Unable to load repository reader");return NULL;
  }
  return exports;
}
