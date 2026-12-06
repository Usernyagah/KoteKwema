import { Link } from "react-router-dom";
import Navigation from "@/components/Navigation";
import Hero from "@/components/Hero";
import Architecture from "@/components/Architecture";
import Expertise from "@/components/Expertise";
import News from "@/components/News";
import Climate from "@/components/Climate";
import Footer from "@/components/Footer";
import StructuredData from "@/components/StructuredData";
import { useSEO } from "@/hooks/useSEO";
import heroImage from "@/assets/hero-architecture.jpg";
import project1 from "@/assets/project-1.jpg";
import project2 from "@/assets/project-2.jpg";
import project3 from "@/assets/project-3.jpg";
import project4 from "@/assets/project-4.jpg";

const Index = () => {
  useSEO({
    title: "Home",
    description: "Kote Kwema is a Nairobi-based architecture, engineering, and construction firm specializing in sustainable design, urban planning, and residential, commercial, and cultural architecture across Kenya.",
    keywords: "architecture firm Nairobi, sustainable architecture Kenya, architectural design Nairobi, urban planning Kenya, commercial architecture, residential design",
  });

  return (
    <div className="min-h-screen">
      <Navigation />
      <main id="main-content">
        <h1 className="sr-only">Kote Kwema — Architecture, Engineering &amp; Construction Studio in Nairobi, Kenya</h1>
        <Hero />
      <section id="studio" className="pt-12 bg-[#1A1A1A]">
        <div className="pl-6 lg:pl-12 pr-6 lg:pr-12">
          <div className="mb-4">
            <h2 className="text-4xl md:text-5xl font-bold tracking-tight text-white">Studio</h2>
          </div>
          
          {/* First Row - Image (3/4) and Text (1/4) */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
            {/* Image - 3/4 width */}
            <Link to="/studio/about" className="md:col-span-3 relative h-[300px] md:h-[450px] block group cursor-pointer">
              <img
                src={heroImage}
                alt="About Kote Kwema Studio"
                loading="lazy"
                decoding="async"
                className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
              />
              <div className="absolute bottom-0 left-0 p-6">
                <span className="text-white text-2xl font-bold">About</span>
              </div>
            </Link>

            {/* Text - 1/4 width */}
            <div className="md:col-span-1 bg-[#333333] p-6 lg:p-8 flex flex-col justify-center h-[250px] md:h-[350px]">
              <p className="text-[#D0D0D0] text-lg font-bold leading-relaxed mb-6">
                We craft sustainable architecture, urban landscapes, and engineering solutions where innovation meets environmental stewardship.
              </p>
              <div className="flex flex-col gap-1">
                <p className="text-[#D0D0D0] text-xl logo-font">
                  KOTE KWEMA
                </p>
                <p className="text-[#D0D0D0] text-sm font-medium">
                  Architecture, Engineering & Construction
                </p>
              </div>
            </div>
          </div>

          {/* Rest of the content - 3 column grid */}
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          {/* Middle Row - 3 images with text overlays */}
          <Link to="/careers/positions" className="col-span-1 relative h-[300px] block group cursor-pointer">
            <img
              src="https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=800&h=600&fit=crop&q=80&auto=format"
              alt="Vacancies"
              loading="lazy"
              decoding="async"
              className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
            />
            <div className="absolute bottom-0 left-0 p-6">
              <span className="text-white text-xl font-bold">Vacancies</span>
            </div>
          </Link>

          <Link to="/careers/benefits" className="col-span-1 relative h-[300px] block group cursor-pointer">
            <img
              src="https://images.unsplash.com/photo-1529156069898-49953e39b3ac?w=800&h=600&fit=crop&q=80&auto=format"
              alt="Equity, Diversity and Inclusion"
              loading="lazy"
              decoding="async"
              className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
            />
            <div className="absolute bottom-0 left-0 p-6">
              <span className="text-white text-xl font-bold">Equity, Diversity and Inclusion</span>
            </div>
          </Link>

          {/* Bottom Row - 3 images with text overlays */}
          <Link to="/studio/about" className="col-span-1 relative h-[300px] block group cursor-pointer">
            <img
              src="https://images.unsplash.com/photo-1552664730-d307ca884978?w=800&h=600&fit=crop&q=80&auto=format"
              alt="Corporate Social Responsibility"
              loading="lazy"
              decoding="async"
              className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
            />
            <div className="absolute bottom-0 left-0 p-6">
              <span className="text-white text-xl font-bold">Corporate Social Responsibility</span>
            </div>
          </Link>


          <Link to="/studio/about" className="col-span-1 relative h-[300px] block group cursor-pointer">
            <img
              src="https://images.unsplash.com/photo-1497366216548-37526070297c?w=800&h=600&fit=crop&q=80&auto=format"
              alt="Studio"
              loading="lazy"
              decoding="async"
              className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
            />
            <div className="absolute bottom-0 left-0 p-6">
              <span className="text-white text-xl font-bold">Studio</span>
            </div>
          </Link>
        </div>
        </div>
      </section>
      <Architecture />
      <Expertise />
      <Climate />
      <News />
      </main>
      <Footer />
      <StructuredData type="Organization" />
      <StructuredData type="WebSite" />
    </div>
  );
};

export default Index;
