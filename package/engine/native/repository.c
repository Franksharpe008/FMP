// Frank Sharpe · FMP · MIT
// Read-only checks for a trusted local controller. Open fresh handles on every query.
#define NAPI_VERSION 8
#include <node_api.h>
#include <git2.h>
#include <string.h>
#include <stdio.h>
#include <limits.h>

typedef struct { napi_env env; napi_value names; unsigned count; size_t bytes; } nameset;
static int entry(const char *name, unsigned flags, void *ctx) {
  nameset *v=ctx;
  // A staged deletion or rename can expose both the old and the new path.
  // Let Git supply its canonical inventory instead of guessing which to omit.
  if(!name || (flags&(GIT_STATUS_CONFLICTED|GIT_STATUS_INDEX_DELETED|GIT_STATUS_INDEX_RENAMED)))return -1;
  size_t len=strlen(name);
  if(!len || len>4096 || name[len-1]=='/' || v->count>=20000 || (v->bytes+=len+1)>8388608)return -1;
  napi_value value;
  if(napi_create_string_utf8(v->env,name,len,&value)!=napi_ok)return -1;
  char checked[4097];size_t used=0;
  if(napi_get_value_string_utf8(v->env,value,checked,sizeof(checked),&used)!=napi_ok || used!=len || memcmp(checked,name,len))return -1;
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
  const char *digits="0123456789abcdef";
  for(size_t k=0;k<sizeof(hash);k++){
   hex[k*2]=digits[hash[k]>>4];hex[k*2+1]=digits[hash[k]&15];
  }
  snprintf(hex+64,8,":%u",(unsigned)(after.st_mode&0111));

  b->items[i].valid=1;
 }
 return;
reject:
 if(fd>=0)close(fd);
}
static napi_value flat(napi_env env,const char *root,napi_value paths,int concurrent){
 uint32_t n;
 struct stat base,current;
 napi_value rows=NULL,v;
 if(napi_get_array_length(env,paths,&n)!=napi_ok||n>20000)return NULL;
 batch b={.items=calloc(n?n:1,sizeof(member)),.n=n,.lanes=concurrent&&n>=24&&n<=512?4:1,.dir=-1};
 atomic_init(&b.bytes,0);
 if(!b.items)return NULL;
 b.dir=open(root,O_RDONLY|O_DIRECTORY|O_CLOEXEC|O_NOFOLLOW);
 if(b.dir<0||fstat(b.dir,&base)||napi_create_array_with_length(env,n,&rows)!=napi_ok)goto reject;
 for(uint32_t i=0;i<n;i++){
  char *name=b.items[i].name;
  if(napi_get_element(env,paths,i,&v)!=napi_ok||!argument(env,v,name,sizeof(b.items[i].name))||
    !name[0]||strchr(name,'/')||!strcmp(name,".")||!strcmp(name,".."))goto reject;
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

static napi_value query(napi_env env,napi_callback_info info){
  char root[PATH_MAX],op[16],base[65];
  napi_value args[3],ret=NULL;
  size_t n=3;git_repository *repo=NULL;git_reference *ref=NULL;
  if(napi_get_cb_info(env,info,&n,args,NULL,NULL)!=napi_ok || n<2 ||
     !argument(env,args[0],root,sizeof(root))||root[0]!='/'||
     !argument(env,args[1],op,sizeof(op)))goto done;
#ifdef __APPLE__
  if((!strcmp(op,"flat")||!strcmp(op,"split"))&&n==3){ret=flat(env,root,args[2],!strcmp(op,"split"));goto done;}
#endif
  if(git_repository_open_ext(&repo,root,GIT_REPOSITORY_OPEN_NO_SEARCH,NULL)<0 || git_repository_is_bare(repo))goto done;
  const char *wd=git_repository_workdir(repo);
  if(!wd || strlen(wd)!=strlen(root)+1 || strncmp(wd,root,strlen(root)) || wd[strlen(root)]!='/')goto done;
  if(!strcmp(op,"root"))ret=args[0];
  else if(!strcmp(op,"paths")){
    git_status_options opt;
    if(git_status_options_init(&opt,GIT_STATUS_OPTIONS_VERSION))goto done;
    opt.show=GIT_STATUS_SHOW_INDEX_AND_WORKDIR;
    opt.flags=GIT_STATUS_OPT_INCLUDE_UNTRACKED|GIT_STATUS_OPT_RECURSE_UNTRACKED_DIRS|GIT_STATUS_OPT_INCLUDE_UNMODIFIED;
    nameset set={.env=env};
    if(napi_create_array(env,&set.names)!=napi_ok || git_status_foreach_ext(repo,&opt,entry,&set)!=0)goto done;
    ret=set.names;
  }else{
    if(git_repository_head(&ref,repo)<0 || !git_reference_is_branch(ref))goto done;
    if(!strcmp(op,"oid")){
      const git_oid *current=git_reference_target(ref);
      if(current){
        char hex[GIT_OID_HEXSZ+1];
        git_oid_tostr(hex,sizeof(hex),current);
        if(napi_create_string_utf8(env,hex,NAPI_AUTO_LENGTH,&ret)!=napi_ok)ret=NULL;
      }
    }else if(!strcmp(op,"branch")){
      const char *name;
      if(git_branch_name(&name,ref)!=0||!name||napi_create_string_utf8(env,name,NAPI_AUTO_LENGTH,&ret)!=napi_ok)ret=NULL;
    }else if((!strcmp(op,"ancestor")||!strcmp(op,"lineage")) && n==3){
      git_oid old;const git_oid *current=git_reference_target(ref);
      if(!current||!argument(env,args[2],base,sizeof(base))||strlen(base)!=40||git_oid_fromstr(&old,base)<0)goto done;
      int ok=git_oid_equal(current,&old)||git_graph_descendant_of(repo,current,&old)==1;
      if(ok && !strcmp(op,"lineage")){
        const char *name;
        if(git_branch_name(&name,ref)!=0||!name||napi_create_string_utf8(env,name,NAPI_AUTO_LENGTH,&ret)!=napi_ok)ret=NULL;
      }else if(ok)ret=args[2];
    }
  }
done:
  git_reference_free(ref);
  git_repository_free(repo);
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
