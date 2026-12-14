import type { Metadata } from "next";
import Link from "next/link";
import { CalendarDays, PoundSterling, Star } from "lucide-react";
import Hero from "@/components/Hero";
import SectionHeading from "@/components/SectionHeading";
import CTASection from "@/components/CTASection";
import StructuredData from "@/components/StructuredData";

export const metadata: Metadata = {
  title: {
    absolute: "Personalised Santa Messages | SantaGuy",
  },
  description:
    "Make a free personalised message from Santa or choose a bespoke Kids or Dad message on Santa Radio, featuring the real voice of Guy Harris.",
  alternates: { canonical: "https://www.santaguy.co.uk/santa-guy-message" },
  openGraph: {
    title: "Personalised Santa Messages | SantaGuy",
    description:
      "Make a free personalised message from Santa or choose a bespoke Kids or Dad message on Santa Radio, featuring the real voice of Guy Harris.",
    url: "https://www.santaguy.co.uk/santa-guy-message",
    type: "website",
    locale: "en_GB",
    siteName: "SantaGuy",
    images: [
      {
        url: "https://www.santaguy.co.uk/santa-guy-logo-og.png",
        width: 1200,
        height: 630,
        alt: "Santa Message — Personalised Santa Messages from Guy Harris",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Personalised Santa Messages | SantaGuy",
    description:
      "Make a free personalised message from Santa or choose a bespoke Kids or Dad message on Santa Radio, featuring the real voice of Guy Harris.",
    images: ["https://www.santaguy.co.uk/santa-guy-logo-og.png"],
    site: "@voiceoverman",
    creator: "@voiceoverman",
  },
};

const serviceSchema = {
  "@context": "https://schema.org",
  "@type": "Service",
  name: "Personalised Santa Messages",
  serviceType: "Personalised Santa Messages",
  description:
    "Make a free personalised message from Santa or choose a bespoke Kids or Dad message on Santa Radio, featuring the real voice of Guy Harris.",
  url: "https://www.santaguy.co.uk/santa-guy-message",
  provider: {
    "@type": "Person",
    "@id": "https://www.santaguy.co.uk/guy-harris-santa-voice#person",
    name: "Guy Harris",
    alternateName: "Santa Guy",
    url: "https://www.santaguy.co.uk/guy-harris-santa-voice",
  },
  areaServed: {
    "@type": "Country",
    name: "United Kingdom",
  },
};

const breadcrumbSchema = {
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: [
    {
      "@type": "ListItem",
      position: 1,
      name: "Home",
      item: "https://www.santaguy.co.uk",
    },
    {
      "@type": "ListItem",
      position: 2,
      name: "Santa Message",
      item: "https://www.santaguy.co.uk/santa-guy-message",
    },
  ],
};

export default function SantaMessagePage() {
  return (
    <>
      <StructuredData data={serviceSchema} />
      <StructuredData data={breadcrumbSchema} />

      <Hero
        title="Personalised Santa Messages"
        subtitle="Make a free message with their name, or choose a bespoke message for Kids or Dad. Both feature the real voice of Santa, recorded by Guy Harris."
        primaryCTA={{ label: "Make a free Santa message", href: "https://www.santaradio.co.uk/free-santa-message" }}
        secondaryCTA={{ label: "Explore bespoke Kids and Dad messages", href: "https://www.santaradio.co.uk/bespoke-santa-messages" }}
        compact
      />

      <section className="py-16 sm:py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div>
              <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 tracking-tight">
                A Message from Santa, Personally for You
              </h2>
              <div className="mt-4 w-16 h-1 bg-santa-red rounded-full" />
              <div className="mt-6 space-y-4 text-gray-600 leading-relaxed">
                <p>
                  Make a free personalised message on SantaRadio.co.uk. Choose a recorded name, then
                  download the message as a video or audio greeting to share.
                </p>
                <p>
                  For something more personal, choose a bespoke message. Tell Santa what the kids
                  are proud of, or give Dad a festive surprise the whole family can laugh at.
                </p>
              </div>
              <div className="mt-8 flex flex-wrap gap-4">
                <Link
                  href="/contact-santa-guy"
                  className="inline-flex items-center gap-2 px-6 py-3 border-2 border-gray-200 text-gray-700 font-semibold rounded-lg hover:border-santa-red hover:text-santa-red transition-colors"
                >
                  Enquire about commercial Santa voiceover
                </Link>
              </div>
            </div>

            <img
              src="/images/message-from-santa.webp"
              alt="Personalised Santa messages from Guy Harris — Voice of Father Christmas and Santa voiceover artist"
              className="rounded-2xl w-full object-cover"
            />
          </div>
        </div>
      </section>

      <section className="py-16 sm:py-20 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <SectionHeading
            title="Who Are Santa Messages For?"
            subtitle="Perfect for brands, agencies, and anyone who wants something truly special"
          />
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 max-w-4xl mx-auto">
            {[
              {
                title: "Brands & Agencies",
                description: "Create unforgettable festive moments for your clients and campaigns with a premium bespoke Santa message.",
                icon: Star,
              },
              {
                title: "Kids Advent Gifts",
                description: "Pick a day in December and let a message from Santa be a great bonus Advent gift. Surprise the kids when they hear their own name by Santa.",
                icon: CalendarDays,
              },
              {
                title: "Free and bespoke options",
                description: "Start with a free message or see the current bespoke options and prices on Santa Radio.",
                icon: PoundSterling,
              },
            ].map((item) => (
              <div
                key={item.title}
                className="bg-white rounded-xl border border-gray-100 p-6 shadow-sm text-center"
              >
                <div className="w-12 h-12 bg-santa-cream rounded-lg flex items-center justify-center mx-auto mb-4">
                  <item.icon className="w-6 h-6 text-santa-red" />
                </div>
                <h3 className="font-semibold text-gray-900 mb-2">{item.title}</h3>
                <p className="text-sm text-gray-600 leading-relaxed">{item.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-10 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <p className="text-gray-600 leading-relaxed max-w-2xl mx-auto">
            Santa messages are delivered by{" "}
            <Link href="/guy-harris-santa-voice" className="text-santa-red hover:text-santa-red-dark font-medium">Guy Harris</Link>
            , the{" "}
            <Link href="/" className="text-santa-red hover:text-santa-red-dark font-medium">UK&apos;s Official Voice of Santa</Link>.
          </p>
        </div>
      </section>

      <CTASection
        title="Ready to Order a Personalised Santa Message?"
        description="Create a free message or explore the bespoke options on SantaRadio.co.uk."
        primaryCTA={{ label: "Make a free Santa message", href: "https://www.santaradio.co.uk/free-santa-message" }}
        secondaryCTA={{ label: "Explore bespoke Kids and Dad messages", href: "https://www.santaradio.co.uk/bespoke-santa-messages" }}
      />
    </>
  );
}
