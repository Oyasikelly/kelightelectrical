"use client";
import Link from "next/link";
import Slider from "react-slick";
import "slick-carousel/slick/slick.css";
import "slick-carousel/slick/slick-theme.css";
import { FaQuoteLeft, FaStar } from "react-icons/fa";
import { initials, useApprovedTestimonials } from "./public/useApprovedTestimonials";

/** Home page carousel of real, approved customer testimonials. */
export default function TestimonialsSection() {
  const { items, loaded } = useApprovedTestimonials({ limit: 12 });

  if (!loaded) return <div className="h-48" aria-hidden="true" />;

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-dashed border-blue-200 bg-white p-8 text-center">
        <p className="text-gray-600">Have we worked for you? We would love to hear how it went.</p>
        <Link
          href="/testimonials#share"
          className="mt-4 inline-block rounded-xl bg-blue-600 px-6 py-3 font-semibold text-white hover:bg-blue-700">
          Share your experience
        </Link>
      </div>
    );
  }

  const settings = {
    dots: true,
    infinite: items.length > 3,
    speed: 600,
    slidesToShow: Math.min(3, items.length),
    slidesToScroll: 1,
    autoplay: items.length > 3,
    autoplaySpeed: 4000,
    pauseOnHover: true,
    responsive: [
      { breakpoint: 1024, settings: { slidesToShow: Math.min(2, items.length), slidesToScroll: 1, infinite: items.length > 2 } },
      { breakpoint: 640, settings: { slidesToShow: 1, slidesToScroll: 1, infinite: items.length > 1 } },
    ],
  };

  return (
    <div className="mx-auto w-full max-w-7xl relative pb-10">
      <Slider {...settings} className="testimonial-slider px-4">
        {items.map((t, index) => (
          <div key={index} className="px-3 pb-8 pt-4">
            <div className="bg-white p-8 rounded-2xl shadow-sm border border-gray-100 hover:shadow-lg transition-shadow duration-300 h-full flex flex-col relative mt-6">
              <div className="absolute -top-8 left-8 flex w-16 h-16 items-center justify-center rounded-full border-4 border-white bg-blue-50 text-lg font-bold text-blue-600 shadow-md">
                {initials(t.name)}
              </div>
              <FaQuoteLeft className="absolute top-6 right-6 text-gray-100 text-4xl" />
              <div className="pt-8 flex-1">
                <div className="flex gap-1 mb-4 text-yellow-400 text-sm" aria-label={`${t.rating} out of 5`}>
                  {[...Array(5)].map((_, i) => (
                    <FaStar key={i} className={i < t.rating ? "opacity-100" : "opacity-30"} />
                  ))}
                </div>
                <p className="text-gray-600 leading-relaxed italic relative z-10">&ldquo;{t.feedback}&rdquo;</p>
              </div>
              <div className="mt-6 pt-6 border-t border-gray-50">
                <h4 className="font-bold text-gray-800">{t.name}</h4>
                {t.role && <p className="text-blue-500 text-xs font-medium uppercase tracking-wider mt-1">{t.role}</p>}
              </div>
            </div>
          </div>
        ))}
      </Slider>
      <div className="mt-4 text-center">
        <Link href="/testimonials" className="text-sm font-medium text-blue-600 hover:underline">
          Read all testimonials · Share yours
        </Link>
      </div>
    </div>
  );
}
