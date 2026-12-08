import type { DeviceAssembly } from './deviceAssembly';
export interface CameraTarget{id:string;label:string;x:number;z:number}
export interface CameraOperatingInput{x:number;z:number;yaw:number;targets:CameraTarget[];rangeMetres?:number;fieldOfViewDegrees?:number}
export interface CameraOperatingResult{state:'offline'|'fault'|'online';detectedTargets:string[];detectionCount:number;rangeMetres:number;fieldOfViewDegrees:number;faults:string[]}
function healthySlot(assembly:DeviceAssembly,slot:string){return assembly.components.some(p=>p.slot===slot&&p.recovered&&p.condition>=0.2&&p.faults.length===0)}
function connected(assembly:DeviceAssembly,as:string,ap:string,bs:string,bp:string){return assembly.connections.some(w=>{const x=assembly.components.find(p=>p.id===w.a.componentId),y=assembly.components.find(p=>p.id===w.b.componentId);return!!x&&!!y&&((x.slot===as&&w.a.interfaceId===ap&&y.slot===bs&&w.b.interfaceId===bp)||(y.slot===as&&w.b.interfaceId===ap&&x.slot===bs&&w.a.interfaceId===bp))})}
export function simulateSecurityCamera(assembly:DeviceAssembly,input:CameraOperatingInput):CameraOperatingResult{
 const faults:string[]=[];for(const slot of['housing','lens','sensor-board','processor','network-interface','mount'])if(!healthySlot(assembly,slot))faults.push('Missing, damaged or faulty '+slot+' component.');
 const paths:Array<[string,string,string,string,string]>=[['housing','mounting.surface','mount','mounting.bracket','Camera housing is not secured to its mount.'],['lens','optical.input','sensor-board','optical.input','Lens-to-sensor optical path is disconnected.'],['sensor-board','data.image','processor','data.image','Image-data path to processor is disconnected.'],['processor','data.network','network-interface','data.ethernet','Ethernet data path is disconnected.'],['processor','power.dc','network-interface','power.poe','PoE power path is disconnected.']];
 for(const[slotA,portA,slotB,portB,message]of paths)if(!connected(assembly,slotA,portA,slotB,portB))faults.push(message);
 const rangeMetres=Number.isFinite(input.rangeMetres)?Math.max(1,Math.min(40,input.rangeMetres!)):18,fieldOfViewDegrees=Number.isFinite(input.fieldOfViewDegrees)?Math.max(20,Math.min(160,input.fieldOfViewDegrees!)):90;
 if(faults.length)return{state:'fault',detectedTargets:[],detectionCount:0,rangeMetres,fieldOfViewDegrees,faults};
 const half=fieldOfViewDegrees*Math.PI/360,fx=Math.sin(input.yaw),fz=Math.cos(input.yaw);
 const detectedTargets=input.targets.filter(t=>{const dx=t.x-input.x,dz=t.z-input.z,d=Math.hypot(dx,dz);return d>=0.35&&d<=rangeMetres&&(dx*fx+dz*fz)/d>=Math.cos(half)}).map(t=>t.label||t.id);
 return{state:'online',detectedTargets,detectionCount:detectedTargets.length,rangeMetres,fieldOfViewDegrees,faults:[]};
}
