"use client"

import Image from "next/image"
import { useState } from "react"

// A big picture. The tile's small one is up at once, since it is nearly always
// loaded already, and the sharp one comes in over it a column at a time.
export default function Vista({ id }: { id: string }) {
  const [there, arrive] = useState(false)
  return (
    <span className="vista" data-in={there || undefined}>
      <Image
        src={`/imgs/explore/s/${id}.webp`}
        width={416}
        height={234}
        unoptimized
        priority
        alt=""
      />
      <Image
        src={`/imgs/explore/b/${id}.webp`}
        width={1664}
        height={936}
        unoptimized
        priority
        alt=""
        ref={(el) => {
          if (el?.complete && el.naturalWidth && !there) arrive(true)
        }}
        onLoad={() => arrive(true)}
      />
    </span>
  )
}
