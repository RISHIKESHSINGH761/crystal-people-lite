import Image from "next/image";

export function Brand() {
  return <div className="brand">
    <Image src="/crystal.svg" width={40} height={40} alt="" priority />
    <span><strong>Crystal People</strong><small>CRYSTAL GROUP</small></span>
    <span className="lite">LITE</span>
  </div>;
}
