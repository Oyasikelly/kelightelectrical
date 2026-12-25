"use client";

import { motion } from "framer-motion";
import { FaStar, FaRegStar } from "react-icons/fa";
import { initials, useApprovedTestimonials } from "../public/useApprovedTestimonials";

/** All approved customer testimonials, shown as a grid on /testimonials. */
export default function TestimonialsSection() {
  const { items, loaded } = useApprovedTestimonials({ limit: 100 });

  return (
    <div className="bg-gradient-to-r from-blue-50 to-blue-100 py-16 px-4 md:px-12">
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8 }}
        className="text-center"
      >
        <h2 className="text-4xl font-extrabold text-gray-800">What Our Clients Say</h2>
        <p className="mt-4 text-lg text-gray-600">
          Real words from customers we have worked for.
        </p>
      </motion.div>

      <div className="mx-auto mt-12 max-w-6xl">
        {!loaded ? (
          <div className="h-40" aria-hidden="true" />
        ) : items.length === 0 ? (
          <p className="mx-auto max-w-lg rounded-2xl bg-white/70 p-6 text-center text-gray-600">
            No testimonials yet. If we have worked for you, be the first to share your experience below.
          </p>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((t, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: Math.min(index, 6) * 0.05 }}
                className="flex flex-col rounded-xl bg-white p-6 text-center shadow-md"
              >
                <span className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full border-4 border-blue-100 bg-blue-50 text-lg font-bold text-blue-600">
                  {initials(t.name)}
                </span>
                <h4 className="text-lg font-semibold text-gray-800">{t.name}</h4>
                {t.role && <p className="text-xs font-medium uppercase tracking-wider text-blue-500">{t.role}</p>}
                <p className="mt-4 flex-1 text-sm italic text-gray-600">&ldquo;{t.feedback}&rdquo;</p>
                <div className="mt-4 flex justify-center" aria-label={`${t.rating} out of 5`}>
                  {Array.from({ length: 5 }, (_, i) =>
                    i < t.rating ? <FaStar key={i} className="text-yellow-400" /> : <FaRegStar key={i} className="text-gray-400" />
                  )}
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>

      <div className="mt-10 text-center">
        <a href="#share" className="rounded-lg bg-blue-500 px-6 py-3 text-white shadow-lg transition hover:bg-blue-600">
          Share your experience
        </a>
      </div>
    </div>
  );
}
