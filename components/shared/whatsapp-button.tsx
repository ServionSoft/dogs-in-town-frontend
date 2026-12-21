import Image from "next/image"

const WHATSAPP_NUMBER = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER

export function WhatsAppButton() {
  if (!WHATSAPP_NUMBER) return null
  return (
    <a
      href={`https://wa.me/${WHATSAPP_NUMBER}`}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Message us on WhatsApp"
      className="fixed right-4 bottom-4 z-40 rounded-full shadow-lg transition-transform hover:scale-105 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
    >
      <Image src="/brand/whatsapp.svg" alt="" width={56} height={56} className="size-12 md:size-14" />
    </a>
  )
}
