// First Motion Protocol · Frank Sharpe · MIT
// Capture mono at the input's own rate, averaging each 1/16000 second before transfer.
class VoiceInput extends AudioWorkletProcessor {
 constructor(){
   super()
   this.frame=new Float32Array(1600)
   this.pos=this.sum=this.count=this.clock=0
   this.port.onmessage=()=>{
     if(this.pos)this.port.postMessage(this.frame.slice(0,this.pos))
     this.port.postMessage(null)
     this.finished=true
   }
 }
 process(inputs){
   if(this.finished)return false
   const samples=inputs[0]?.[0]
   if(!samples)return true
   for(const sample of samples){
     this.sum+=sample;this.count++;this.clock+=16000
     if(this.clock>=sampleRate){
       this.frame[this.pos++]=this.sum/this.count
       this.clock-=sampleRate;this.sum=this.count=0
       if(this.pos===this.frame.length){
         this.port.postMessage(this.frame,[this.frame.buffer])
         this.frame=new Float32Array(1600);this.pos=0
       }
     }
   }
   return true
 }
}
registerProcessor('fmp-voice',VoiceInput)
