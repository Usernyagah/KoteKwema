import { useEffect, useMemo } from 'react';
import { useLocation } from 'react-router-dom';
import { useSSRContext } from '@/context/SSRContext';
import { BASE_SEO_DESCRIPTION, BASE_SEO_IMAGE, BASE_SITE_URL } from '@/hooks/useSEO';

interface StructuredDataProps {
  type?: 'Organization' | 'WebSite' | 'BreadcrumbList' | 'Article';
  data?: Record<string, unknown>;
}

const buildStructuredData = (
  type: StructuredDataProps['type'],
  pathname: string,
  data?: Record<string, unknown>
): Record<string, unknown> => {
  const currentUrl = `${BASE_SITE_URL}${pathname}`;

  switch (type) {
    case 'Organization':
      return {
        '@context': 'https://schema.org',
        '@type': 'Organization',
        name: 'Kote Kwema',
        url: BASE_SITE_URL,
        logo: {
          '@type': 'ImageObject',
          url: BASE_SEO_IMAGE,
          width: 512,
          height: 512,
        },
        image: BASE_SEO_IMAGE,
        description: BASE_SEO_DESCRIPTION,
        address: {
          '@type': 'PostalAddress',
          addressLocality: 'Nairobi',
          addressCountry: 'KE',
        },
        sameAs: ['https://x.com/KoteKwema'],
        ...data,
      };

    case 'WebSite':
      return {
        '@context': 'https://schema.org',
        '@type': 'WebSite',
        name: 'Kote Kwema',
        url: BASE_SITE_URL,
        potentialAction: {
          '@type': 'SearchAction',
          target: {
            '@type': 'EntryPoint',
            urlTemplate: `${BASE_SITE_URL}/projects/all?q={search_term_string}`,
          },
          'query-input': 'required name=search_term_string',
        },
        ...data,
      };

    case 'BreadcrumbList':
      if (data && Array.isArray(data.itemListElement)) {
        return {
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          itemListElement: data.itemListElement,
        };
      }
      return {};

    case 'Article':
      return {
        '@context': 'https://schema.org',
        '@type': 'Article',
        headline: data?.headline || 'Kote Kwema Architecture',
        url: currentUrl,
        ...data,
      };

    default:
      return data || {};
  }
};

const StructuredData = ({ type = 'Organization', data }: StructuredDataProps) => {
  const location = useLocation();
  const { headCollector } = useSSRContext();

  const structuredData = useMemo(
    () => buildStructuredData(type, location.pathname, data),
    [type, location.pathname, data]
  );

  if (headCollector && Object.keys(structuredData).length > 0) {
    headCollector.structuredData.push(structuredData);
  }

  useEffect(() => {
    // Remove SSR-injected structured data script once client mounts
    document.querySelectorAll('script[data-ssr-ld="true"]').forEach((el) => el.remove());

    const scriptId = `structured-data-${(type || 'custom').toLowerCase()}`;
    const existingScript = document.getElementById(scriptId);
    if (existingScript) {
      existingScript.remove();
    }

    if (Object.keys(structuredData).length === 0) return;

    const script = document.createElement('script');
    script.id = scriptId;
    script.type = 'application/ld+json';
    script.text = JSON.stringify(structuredData);
    document.head.appendChild(script);

    return () => {
      const scriptToRemove = document.getElementById(scriptId);
      if (scriptToRemove) {
        scriptToRemove.remove();
      }
    };
  }, [type, structuredData]);

  return null;
};

export default StructuredData;
