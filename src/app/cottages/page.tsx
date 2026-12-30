"use client";

import Image from "next/image";
import Link from "next/link";
import styles from "./cottages.module.css";
import { ArrowDown, ArrowLeft, ArrowUpRight, ChevronDown, House, Menu, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import SiteNav from "../components/SiteNav";
import EnquiryForm from "../components/EnquiryForm";

const cottageTypes = [
  {
    className: "cottage-pin-big",
    title: "2 BHK · Room to grow",
    detail: "Two private bedrooms, an open living space and a deck for time outdoors.",
    href: "/cottages/two-bedroom",
  },
  {
    className: "cottage-pin-small",
    title: "1 BHK · Full feeling",
    detail: "Natural light, honest materials and a garden edge make compact living feel generous.",
    href: "/cottages/one-bedroom",
  },
];

const cottageFaqs = [
  { question: "What cottage plans are available?", answer: "Explore one and two-bedroom cottage plans. Both bring living spaces close to the garden, with a private place to rest." },
  { question: "What is included with each cottage?", answer: "Each home is designed with a full kitchen, bathroom, storage, durable exterior materials and a thoughtfully landscaped setting." },
  { question: "Can I arrange a visit?", answer: "Yes. Reach out to our team and we will help you arrange a visit, explore availability and answer any questions about life at Marietta Mews." },
  { question: "How do I enquire about availability?", answer: "Use the enquiry link below or email hello@mariettamews.com. We will share the latest availability and next steps." },
];

export default function CottagesPage() {
  const router = useRouter();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [openingPlan, setOpeningPlan] = useState(false);
  const [openingTwoBedroom, setOpeningTwoBedroom] = useState(false);
  useEffect(() => {
    const resetPlanTransition = () => {
      setOpeningPlan(false);
      setOpeningTwoBedroom(false);
    };
    resetPlanTransition();
    window.addEventListener("pageshow", resetPlanTransition);
    window.addEventListener("popstate", resetPlanTransition);
    return () => {
      resetPlanTransition();
      window.removeEventListener("pageshow", resetPlanTransition);
      window.removeEventListener("popstate", resetPlanTransition);
    };
  }, []);
  const returnToMasterplan = () => {
    window.sessionStorage.setItem("marietta-return-to-masterplan", "true");
    // Navigate explicitly instead of router.back(): history may hold the 1 BHK page.
    router.push("/#masterplan");
  };
  return (
    <main className={`cottage-page ${styles.page}`}>
      <section className={`cottage-hero ${openingPlan ? "is-plan-opening" : ""} ${openingTwoBedroom ? "is-two-bedroom-opening" : ""}`}>
        <div className="cottage-scene-frame">
          <Image
            className="cottage-scene"
            src="/media/Zooming_into_cottage_scene_details_2K_20261027160207.jpg"
            alt="Aerial view of Marietta Mews cottages surrounded by gardens and tree-lined roads"
            width={2752}
            height={1536}
            priority
            quality={100}
            unoptimized
            sizes="100vw"
          />
        </div>
        <div className="cottage-scene-shade" aria-hidden="true" />
        <div className="render-note">This artistic rendering is for illustration only</div>

        <header className="cottage-header">
          <button className="cottage-brand" type="button" onClick={returnToMasterplan} aria-label="Return to the master plan"><span>M</span><b>Marietta Mews</b></button>
          <SiteNav className="cottage-desktop-nav" rentalsHref="/cottages" active="rentals" />
          <a href="mailto:hello@mariettamews.com">Enquire <ArrowUpRight size={13} /></a>
          <button className="cottage-hamburger" type="button" aria-label="Open cottage navigation" aria-expanded={mobileMenuOpen} onClick={() => setMobileMenuOpen(true)}><Menu size={17} strokeWidth={1.5} /></button>
        </header>

        <div className={`mobile-menu cottage-mobile-menu ${mobileMenuOpen ? "is-open" : ""}`} aria-hidden={!mobileMenuOpen}>
          <div className="mobile-menu-head"><span>Marietta Mews</span><button type="button" aria-label="Close navigation" onClick={() => setMobileMenuOpen(false)}><X size={18} /></button></div>
          <nav aria-label="Cottage navigation">
            <Link href="/#masterplan" onClick={() => setMobileMenuOpen(false)}><span>01</span>Design &amp; Layout</Link>
          <Link href="/cottages" onClick={() => setMobileMenuOpen(false)}><span>02</span>Rentals</Link>
            <Link href="/location" onClick={() => setMobileMenuOpen(false)}><span>03</span>Location</Link>
            <Link href="/contact" onClick={() => setMobileMenuOpen(false)}><span>04</span>Contact</Link>
          </nav>
          <p>Marietta, Oklahoma<br />The cottage collection</p>
        </div>

        <div className="cottage-intro" aria-labelledby="cottage-title">
          <div className="cottage-kicker">Your place, your pace</div>
          <h1 id="cottage-title">Two ways to<br /><em>feel at home.</em></h1>
          <p>Each cottage is shaped by light, landscape and a quieter rhythm—compact where it should be, generous where it matters.</p>
        </div>

        <nav className="cottage-pin-layer" aria-label="Explore cottage details">
          {cottageTypes.map(({ className, title, detail, href }) => (
            <a className={`cottage-type-pin ${className}`} href={href} key={title} onClick={(event) => {
              if (!href.startsWith("/")) return;
              event.preventDefault();
              if (openingPlan) return;
              setOpeningTwoBedroom(href === "/cottages/two-bedroom");
              setOpeningPlan(true);
              window.setTimeout(() => router.push(href), 680);
            }}>
              <span><House size={14} strokeWidth={1.4} /></span>
              <b>{title}</b>
              <small>{detail}</small>
            </a>
          ))}
        </nav>

        <footer className="cottage-footer">
          <button type="button" onClick={returnToMasterplan}><ArrowLeft size={13} /> Back to master plan</button>
          <a href="#exterior">Discover the cottage <ArrowDown size={13} /></a>
        </footer>
      </section>

      <section className={`cottage-details ${styles.details}`} aria-label="Cottage details">
        <div className="cottage-details-intro">
          <div className="cottage-details-meta">
            <p>Small footprint <span>·</span> Full feeling</p>
            <h2>A home that leaves<br /><em>room for life.</em></h2>
          </div>
          <p className="cottage-details-lede">Homes shaped for everyday comfort, with natural light, honest materials and the outdoors close by.</p>
        </div>

        <article className="cottage-detail-row cottage-layout-row" id="exterior">
          <figure className="cottage-detail-image">
            <Image src="/media/cottages/cottage-exterior.jpg" alt="Sage green cottage with a metal roof, garden and outdoor seating" width={2752} height={1536} quality={95} unoptimized sizes="(max-width: 760px) 100vw, 52vw" />
            <figcaption className="render-caption">This artistic rendering is for illustration only</figcaption>
          </figure>
          <div className="cottage-detail-copy">
            <span>01 / Outside in</span>
            <h3>Outside feels<br /><em>close to home.</em></h3>
            <p>Step from your front door into a quieter landscape. Garden paths, a welcoming porch and generous windows keep you connected to the outdoors.</p>
          </div>
        </article>

        <article className="cottage-detail-row is-reversed cottage-layout-row" id="plan">
          <figure className="cottage-detail-image cottage-plan-image">
            <Image src="/media/cottages/cottage-floor-plan.jpg" alt="One-bedroom cottage floor plan with an open kitchen and living room" width={2752} height={1536} quality={95} unoptimized sizes="(max-width: 760px) 100vw, 52vw" />
            <figcaption className="render-caption">This artistic rendering is for illustration only</figcaption>
          </figure>
          <div className="cottage-detail-copy">
            <span>02 / One-bedroom plan</span>
            <h3>Every space<br /><em>has a purpose.</em></h3>
            <p>The kitchen and living room share an easy, open centre. A separate bedroom, bathroom and closet give the quieter moments their own space.</p>
            <div className="cottage-plan-facts"><b>1 bed</b><b>1 bath</b><b>Open living</b></div>
          </div>
        </article>

        <article className="cottage-material-card" id="craft">
          <div className="cottage-detail-copy">
            <span>03 / The details</span>
            <h3>Made to feel<br /><em>at home.</em></h3>
            <p>Sage siding, a metal roof, dark-framed windows and warm cedar create a calm, cohesive look that belongs in this landscape.</p>
          </div>
          <figure className="cottage-material-image">
            <Image src="/media/cottages/cottage-materials-exploded.webp" alt="Exploded view of a cottage showing the metal roof, wood lap siding, cedar step and concrete foundation" width={1312} height={1199} quality={95} sizes="(max-width: 760px) 100vw, 63vw" />
            <figcaption className="render-caption">This artistic rendering is for illustration only</figcaption>
          </figure>
        </article>

        <div className="cottage-cta">
          <p>Marietta Mews, Oklahoma</p>
          <a href="mailto:hello@mariettamews.com">Enquire about a cottage <ArrowUpRight size={15} /></a>
        </div>
      </section>

      <section className="cottage-faq" aria-labelledby="cottage-faq-title">
        <div className="cottage-faq-intro">
          <p>Questions, answered</p>
          <h2 id="cottage-faq-title">A little more<br /><em>to know.</em></h2>
        </div>
        <div className="cottage-faq-list">
          {cottageFaqs.map(({ question, answer }, index) => {
            const isOpen = openFaq === index;
            return <article className={`cottage-faq-item${isOpen ? " is-open" : ""}`} key={question}>
              <button type="button" onClick={() => setOpenFaq(isOpen ? null : index)} aria-expanded={isOpen} aria-controls={`cottage-faq-answer-${index}`}>
                <span>{String(index + 1).padStart(2, "0")}</span><b>{question}</b><ChevronDown size={17} aria-hidden="true" />
              </button>
              <div id={`cottage-faq-answer-${index}`} className="cottage-faq-answer"><p>{answer}</p></div>
            </article>;
          })}
        </div>
      </section>

      <section className="contact-section cottage-contact-section" id="contact">
        <div className="contact-intro">
          <div className="section-kicker light">Contact us</div>
          <h2>Let&apos;s find your<br /><em>place here.</em></h2>
          <p>Tell us a little about what you are looking for. We will help you explore cottages, availability and life at Marietta Mews.</p>
          <a href="mailto:hello@mariettamews.com">hello@mariettamews.com</a>
        </div>
        <EnquiryForm variant="home" formSource="Cottages FAQ Form (/cottages#contact)" pagePath="/cottages#contact" />
      </section>

      <footer className="cottage-site-footer">
        <div className="cottage-footer-top">
          <div>
            <p>Marietta Mews <span>·</span> Oklahoma</p>
            <h2>Find your<br /><em>place here.</em></h2>
          </div>
          <a href="mailto:hello@mariettamews.com">Start a conversation <ArrowUpRight size={15} /></a>
        </div>
        <nav aria-label="Cottage footer navigation">
          <a href="#exterior">Outside in</a>
          <a href="#plan">The plan</a>
          <a href="#craft">Materials</a>
          <button type="button" onClick={returnToMasterplan}>Back to masterplan</button>
        </nav>
        <div className="cottage-footer-bottom"><span>Marietta Mews</span><span>A simpler tomorrow</span><span>© 2026</span></div>
      </footer>
    </main>
  );
}
