import Image from "next/image";

// The redesign starts here: the name, hand-lettered, over the illustration.
export default function Home() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-[clamp(0.75rem,3vh,2rem)] bg-black px-6">
      <h1 className="relative font-hand text-cream text-[clamp(3.5rem,11vw,6rem)] leading-none font-medium tracking-[0.06em]">
        nabiha
        {/* the little plus from the mockup, hung off the top right so the letters stay centred */}
        <span aria-hidden="true" className="absolute top-[0.1em] left-full ml-[0.1em] text-[0.42em] leading-none tracking-normal">
          +
        </span>
      </h1>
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
