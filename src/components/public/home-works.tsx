"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import type { Event } from "@/types/database";

import Image from "next/image";

gsap.registerPlugin(ScrollTrigger);

interface HomeWorksProps {
  events: Event[];
}

export function HomeWorks({ events }: HomeWorksProps) {
  const overlayRefs = useRef<(HTMLDivElement | null)[]>([]);
  const previewRef = useRef<HTMLDivElement>(null);
  const [currentIndex, setCurrentIndex] = useState<number | null>(null);

  const text = `Explore the recent campus events and activities
meticulously covered, curated, and
archived by the club.`;

  const mouse = useRef({ x: 0, y: 0 });
  const moveX = useRef<any>(null);
  const moveY = useRef<any>(null);

  useGSAP(() => {
    if (!previewRef.current) return;

    moveX.current = gsap.quickTo(previewRef.current, "x", {
      duration: 1.2,
      ease: "power3.out",
    });
    moveY.current = gsap.quickTo(previewRef.current, "y", {
      duration: 1.5,
      ease: "power3.out",
    });

    gsap.from(".project-item", {
      y: 100,
      opacity: 0,
      delay: 0.2,
      duration: 0.8,
      stagger: 0.15,
      ease: "back.out",
      scrollTrigger: {
        trigger: ".project-container",
        start: "top 80%",
      },
    });
  }, []);

  const handleMouseEnter = (index: number) => {
    if (window.innerWidth < 768) return;
    setCurrentIndex(index);

    const el = overlayRefs.current[index];
    if (!el) return;

    gsap.killTweensOf(el);
    gsap.fromTo(
      el,
      {
        clipPath: "polygon(0 100%, 100% 100%, 100% 100%, 0 100%)",
      },
      {
        clipPath: "polygon(0 0, 100% 0, 100% 100%, 0% 100%)",
        duration: 0.15,
        ease: "easeOut",
      }
    );

    if (previewRef.current) {
      gsap.to(previewRef.current, {
        opacity: 1,
        scale: 1,
        duration: 0.3,
        ease: "easeOut",
      });
    }
  };

  const handleMouseLeave = (index: number) => {
    if (window.innerWidth < 768) return;
    setCurrentIndex(null);

    const el = overlayRefs.current[index];
    if (!el) return;

    gsap.killTweensOf(el);
    gsap.to(el, {
      clipPath: "polygon(0 100%, 100% 100%, 100% 100%, 0 100%)",
      duration: 0.2,
      ease: "power2.in",
    });

    if (previewRef.current) {
      gsap.to(previewRef.current, {
        opacity: 0,
        scale: 0.95,
        duration: 0.3,
        ease: "easeOut",
      });
    }
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (window.innerWidth < 768 || !moveX.current || !moveY.current) return;
    mouse.current.x = e.clientX + 24;
    mouse.current.y = e.clientY + 24;
    moveX.current(mouse.current.x);
    moveY.current(mouse.current.y);
  };

  return (
    <section id="work" className="flex flex-col min-h-screen pb-16 font-amiamie bg-white dark:bg-black text-black dark:text-white">
      <div className="overflow-hidden">
        <div style={{ clipPath: "polygon(0 0, 100% 0, 100% 100%, 0 100%)" }}>
          <div className="flex flex-col justify-center gap-12 pt-16 sm:gap-16">
            <p className="text-sm font-light tracking-[0.5rem] uppercase px-10">
              Preserving Memories, Pixel-Perfect
            </p>
            <div className="px-10">
              <h1 className="flex flex-col gap-12 uppercase banner-text-responsive sm:gap-16 md:block">
                <span>Recent </span>
                <span>Events</span>
              </h1>
            </div>
          </div>
        </div>
        <div className="relative px-10 mt-12">
          <div className="absolute inset-x-0 border-t-2 opacity-10" />
          <div className="py-12 sm:py-16 text-end">
            <div className="font-light uppercase value-text-responsive">
              <span>{text}</span>
            </div>
          </div>
        </div>
      </div>

      <div
        className="relative flex flex-col font-light project-container"
        onMouseMove={handleMouseMove}
      >
        {events.map((event, index) => (
          <Link
            href={`/gallery/${event.id}`}
            key={event.id}
            className="relative flex flex-col gap-1 py-6 cursor-pointer group md:gap-0 project-item"
            onMouseEnter={() => handleMouseEnter(index)}
            onMouseLeave={() => handleMouseLeave(index)}
          >
            {/* Slide-reveal overlay on hover */}
            <div
              ref={(el) => {
                overlayRefs.current[index] = el;
              }}
              className="absolute inset-0 hidden md:block duration-200 bg-black dark:bg-white/10 -z-10 clip-path"
            />

            {/* Event title & details */}
            <div className="flex justify-between px-10 text-black dark:text-white transition-all duration-500 md:group-hover:px-12 md:group-hover:text-white dark:md:group-hover:text-sageGreen font-amiamie-round font-black">
              <h2 className="lg:text-[32px] text-[26px] leading-none">
                {event.title}
              </h2>
              <ArrowUpRight className="md:size-6 size-5" />
            </div>

            {/* Divider */}
            <div className="w-full h-0.5 bg-black/10 dark:bg-white/10 my-4" />

            {/* Metadata (date, venue, organizing club) */}
            <div className="flex px-10 text-xs leading-loose uppercase transition-all duration-500 md:text-sm gap-x-5 md:group-hover:px-12 text-black/60 dark:text-white/60 md:group-hover:text-white/80">
              {event.event_date && (
                <p>
                  {new Date(event.event_date).toLocaleDateString("en-US", {
                    year: "numeric",
                    month: "long",
                    day: "numeric",
                  })}
                </p>
              )}
              {event.organizing_club && <p>• {event.organizing_club}</p>}
              {event.venue && <p>• {event.venue}</p>}
            </div>

            {/* Mobile preview image card */}
            <div className="relative flex items-center justify-center px-10 mt-4 md:hidden h-[250px] w-full">
              <Image
                src={event.cover_photo_url || "/images/man.jpg"}
                alt={event.title}
                fill
                sizes="(max-width: 768px) 100vw, 360px"
                className="object-cover rounded-3xl brightness-50"
              />
              <div className="absolute text-center text-white px-6 z-10">
                <p className="text-xs uppercase tracking-widest">{event.category || "Gallery"}</p>
                <p className="text-xl font-bold font-amiamie-round mt-1">{event.title}</p>
              </div>
            </div>
          </Link>
        ))}

        {/* Desktop floating preview card */}
        <div
          ref={previewRef}
          className="fixed -top-1/4 left-0 z-50 overflow-hidden border-4 border-black dark:border-white pointer-events-none w-[360px] h-[240px] md:block hidden opacity-0 rounded-2xl shadow-2xl"
        >
          {currentIndex !== null && events[currentIndex] && (
            <Image
              src={events[currentIndex].cover_photo_url || "/images/man.jpg"}
              alt="preview"
              fill
              sizes="360px"
              className="object-cover"
            />
          )}
        </div>
      </div>
    </section>
  );
}
