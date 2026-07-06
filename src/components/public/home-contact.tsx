"use client";

import React from "react";
import { useGSAP } from "@gsap/react";
import { AnimatedHeaderSection } from "./AnimatedHeaderSection";
import { Marquee } from "./Marquee";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

export function HomeContact() {
  const text = `Got a question, event coverage proposal or feedback?
We'd love to hear from you and discuss further!`;

  const items = [
    "just capture, we process",
    "just capture, we process",
    "just capture, we process",
    "just capture, we process",
    "just capture, we process",
  ];

  const socials = [
    { name: "Instagram", href: "https://www.instagram.com/" },
    { name: "Youtube", href: "https://www.youtube.com/" },
    { name: "LinkedIn", href: "https://www.linkedin.com/" },
    { name: "GitHub", href: "https://github.com/" },
  ];

  useGSAP(() => {
    gsap.from(".social-link", {
      y: 100,
      opacity: 0,
      delay: 0.2,
      duration: 0.8,
      stagger: 0.15,
      ease: "back.out",
      scrollTrigger: {
        trigger: ".social-link-container",
        start: "top 85%",
      },
    });
  }, []);

  return (
    <section
      id="contact"
      className="flex flex-col justify-between min-h-screen bg-black rounded-t-[2.5rem] font-amiamie text-white"
    >
      <div>
        <AnimatedHeaderSection
          subTitle="You Dream It, We Capture It"
          title="Contact"
          text={text}
          textColor="text-white"
          withScrollTrigger={true}
        />
        
        <div className="flex px-10 font-light text-white uppercase lg:text-[32px] text-[26px] leading-none mb-16 mt-8 social-link-container">
          <div className="flex flex-col w-full gap-10">
            <div className="social-link">
              <h2>E-mail</h2>
              <div className="w-full h-px my-3 bg-white/20" />
              <p className="text-xl tracking-wider lowercase md:text-2xl lg:text-3xl text-sageGreen font-normal">
                photography_wbc@cbit.ac.in
              </p>
            </div>
            
            <div className="social-link">
              <h2>Social Media</h2>
              <div className="w-full h-px my-3 bg-white/20" />
              <div className="flex flex-wrap gap-x-4 gap-y-2 mt-2">
                <a
                  href="https://www.instagram.com/cbitphotoclub"
                  target="_blank"
                  rel="noreferrer"
                  className="text-xl tracking-wider lowercase md:text-2xl lg:text-3xl text-sageGreen font-normal hover:text-white transition-colors duration-200"
                >
                  @cbitphotoclub (Instagram)
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
      <Marquee items={items} className="text-white bg-transparent border-t border-white/10" />
    </section>
  );
}
