import { useEffect } from 'react';
import { useSSRContext } from '@/context/SSRContext';

export interface SEOProps {
  title?: string;
  description?: string;
  keywords?: string;
  image?: string;
  url?: string;
  type?: string;
  robots?: string;
}

export const BASE_SITE_URL = 'https://kotekwema.com';
export const BASE_SEO_TITLE = 'Kote Kwema - Architecture Firm in Nairobi';
export const BASE_SEO_DESCRIPTION =
  'Nairobi-based architecture firm creating innovative and sustainable designs across residential, commercial, and cultural spaces in Kenya.';
export const BASE_SEO_IMAGE = `${BASE_SITE_URL}/favicon/android-chrome-512x512.png`;

export const resolveFullTitle = (title?: string) =>
  title ? `${title} | ${BASE_SEO_TITLE}` : BASE_SEO_TITLE;

export const useSEO = ({
  title,
  description,
  keywords,
  image,
  url,
  type = 'website',
  robots = 'index, follow',
}: SEOProps) => {
  const { headCollector } = useSSRContext();

  if (headCollector) {
    headCollector.title = resolveFullTitle(title);
    headCollector.description = description || BASE_SEO_DESCRIPTION;
    if (keywords) headCollector.keywords = keywords;
    headCollector.image = image || BASE_SEO_IMAGE;
    if (url) headCollector.url = url;
    headCollector.type = type;
    headCollector.robots = robots;
  }

  useEffect(() => {
    const resolvedTitle = resolveFullTitle(title);
    const resolvedDescription = description || BASE_SEO_DESCRIPTION;
    const resolvedUrl = url || `${BASE_SITE_URL}${window.location.pathname}`;
    const resolvedImage = image || BASE_SEO_IMAGE;

    document.title = resolvedTitle;

    const updateMetaTag = (name: string, content: string, attribute: string = 'name') => {
      let element = document.querySelector(`meta[${attribute}="${name}"]`) as HTMLMetaElement;
      if (!element) {
        element = document.createElement('meta');
        element.setAttribute(attribute, name);
        document.head.appendChild(element);
      }
      element.setAttribute('content', content);
    };

    updateMetaTag('description', resolvedDescription);
    updateMetaTag('robots', robots);
    if (keywords) {
      updateMetaTag('keywords', keywords);
    }

    updateMetaTag('og:title', resolvedTitle, 'property');
    updateMetaTag('og:description', resolvedDescription, 'property');
    updateMetaTag('og:type', type, 'property');
    updateMetaTag('og:url', resolvedUrl, 'property');
    updateMetaTag('og:image', resolvedImage, 'property');

    updateMetaTag('twitter:card', 'summary_large_image');
    updateMetaTag('twitter:title', resolvedTitle);
    updateMetaTag('twitter:description', resolvedDescription);
    updateMetaTag('twitter:image', resolvedImage);

    let canonical = document.querySelector('link[rel="canonical"]') as HTMLLinkElement;
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.setAttribute('rel', 'canonical');
      document.head.appendChild(canonical);
    }
    canonical.setAttribute('href', resolvedUrl);
  }, [title, description, keywords, image, url, type, robots]);
};
