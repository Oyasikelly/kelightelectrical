"use client";
import React from "react";
import "slick-carousel/slick/slick.css";
import "slick-carousel/slick/slick-theme.css";
// components
import Section from "@/components/Section";
import TestimonialsPage from "@/components/pages/TestimonialsPage";
import TestimonialForm from "@/components/public/TestimonialForm";

export default function Testimonials() {
	return (
		<>
			<Section>
				<TestimonialsPage />
			</Section>
			<section id="share" className="bg-white px-4 py-16">
				<div className="mx-auto max-w-2xl">
					<h2 className="text-center text-3xl font-extrabold text-gray-800">Worked with us? Share your experience</h2>
					<p className="mb-8 mt-3 text-center text-gray-600">
						Your words help other customers choose with confidence. Testimonials appear after a quick review.
					</p>
					<TestimonialForm />
				</div>
			</section>
		</>
	);
}
