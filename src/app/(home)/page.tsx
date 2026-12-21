import HomeIntro from "@/components/home/HomeIntro";

// The home page: the cut-out name, the portrait, a caption and three links.
// "About me" opens a wall of pictures over the page. Everything lives in HomeIntro
// (the motion) and home.css (the look).
export default function Home() {
  return <HomeIntro />;
}
