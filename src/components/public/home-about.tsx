"use client";

import React, { useRef } from "react";
import Image from "next/image";
import { AnimatedHeaderSection } from "./AnimatedHeaderSection";
import { AnimatedTextLines } from "./AnimatedTextLines";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

export function HomeAbout() {
  const imgRef = useRef<HTMLImageElement>(null);
  
  const text = `Capturing the details,
preserving the legacy. We bring together
visual arts and technical excellence.`;

  const aboutText = `The CBIT Photo Club (CPC) is the official photography community of Chaitanya Bharathi Institute of Technology (CBIT), dedicated to fostering creativity, visual storytelling, and technical excellence through the art of photography.
Our mission is to inspire students to explore photography beyond just taking pictures. Through hands-on learning, collaboration, and creative expression, we provide opportunities for members to develop technical expertise, artistic vision, and teamwork.
CPC actively documents the institute's flagship events, cultural festivals, technical fests, sports meets, workshops, seminars, and student initiatives. We organize photography walks, photo hunts, editing sessions, workshops, competitions, and exhibitions.
More than a photography club, CPC is a creative family that believes every frame has a story to tell. We strive to preserve the spirit of CBIT while empowering students to learn, create, collaborate, and inspire.`;

  useGSAP(() => {
    gsap.to("#about", {
      scale: 0.95,
      scrollTrigger: {
        trigger: "#about",
        start: "bottom 95%",
        end: "bottom 15%",
        scrub: true,
      },
      ease: "power1.inOut",
    });

    if (imgRef.current) {
      gsap.set(imgRef.current, {
        clipPath: "polygon(0 100%, 100% 100%, 100% 100%, 0% 100%)",
      });
      gsap.to(imgRef.current, {
        clipPath: "polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%)",
        duration: 1.5,
        ease: "power4.out",
        scrollTrigger: {
          trigger: imgRef.current,
          start: "top 80%",
        },
      });
    }
  }, []);

  return (
    <section id="about" className="min-h-screen bg-black rounded-b-[2.5rem] font-amiamie text-white pb-24">
      <AnimatedHeaderSection
        subTitle="CBIT Photo Club"
        title="About CPC"
        text={text}
        textColor="text-white"
        withScrollTrigger={true}
      />
      <div className="flex flex-col items-center justify-between gap-16 px-10 pb-16 text-xl font-light tracking-wide lg:flex-row md:text-2xl lg:text-3xl text-white/60">
        <div className="relative w-full max-w-md aspect-[3/4] overflow-hidden rounded-3xl shadow-2xl">
          <Image
            ref={imgRef as any}
            src="https://img.magnific.com/free-photo/top-view-photo-camera-wooden-table_23-2148666235.jpg?semt=ais_hybrid&w=740&q=80"
            alt="CPC Team"
            fill
            sizes="(max-width: 768px) 100vw, 450px"
            className="object-cover"
            priority
          />
        </div>
        <AnimatedTextLines text={aboutText} className="w-full lg:max-w-2xl font-light" />
      </div>
    </section>
  );
}
