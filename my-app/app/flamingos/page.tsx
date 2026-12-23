import type { Metadata } from "next"
import Keeper from "@/components/madison/Keeper"

export const metadata: Metadata = {
  title: "Flamingo keeper",
  robots: { index: false, follow: false },
}
export default function Page() {
  return <Keeper />
}
