import { LoaderCircle } from "lucide-react";

export default function Loading() {
  return <main className="status-page" role="status"><LoaderCircle className="spin" size={28} /><h1>Loading workspace</h1></main>;
}
