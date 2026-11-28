import Image from "next/image";

// The redesign starts here: a black screen with the illustration centred on it.
export default function Home() {
  return (
    <main className="grid min-h-dvh place-items-center bg-black px-6">
      <Image
        src="/images/nabiha-illustration.webp"
        alt="Illustration of Nabiha in a hoodie, smiling behind her laptop"
        width={1312}
        height={1199}
        priority
        sizes="(max-width: 640px) 78vw, 440px"
        className="h-auto w-[min(78vw,440px)] select-none"
        draggable={false}
      />
    </main>
  );
}
