import { createContext, useContext, ReactNode } from "react";

export interface HeadData {
  title?: string;
  description?: string;
  keywords?: string;
  image?: string;
  url?: string;
  type?: string;
  robots?: string;
  structuredData: Record<string, unknown>[];
}

export interface InitialProperty {
  id: string;
  title: string;
  description: string;
  category: string;
  location: string;
  price?: number;
  bedrooms?: number;
  bathrooms?: number;
  area?: number;
  images: string[];
  team?: string[];
  consultants?: string[];
  createdAtMs?: number;
}

export interface InitialNewsArticle {
  id: string;
  title: string;
  summary: string;
  content: string;
  author?: string;
  category?: string;
  imageUrl?: string;
  published: boolean;
  publishedDateMs?: number;
  createdAtMs?: number;
}

export interface InitialTeamMember {
  name: string;
  role: string;
  bio: string;
  image: string;
}

export interface InitialSiteData {
  properties?: InitialProperty[];
  news?: InitialNewsArticle[];
  teamMembers?: InitialTeamMember[];
}

interface SSRContextValue {
  headCollector?: HeadData;
  initialData?: InitialSiteData;
}

const SSRContext = createContext<SSRContextValue>({});

declare global {
  interface Window {
    __INITIAL_DATA__?: InitialSiteData;
  }
}

export const getClientInitialData = (): InitialSiteData | undefined => {
  if (typeof window !== "undefined" && window.__INITIAL_DATA__) {
    return window.__INITIAL_DATA__;
  }
  return undefined;
};

export const SSRProvider = ({
  headCollector,
  initialData,
  children,
}: SSRContextValue & { children: ReactNode }) => (
  <SSRContext.Provider value={{ headCollector, initialData }}>
    {children}
  </SSRContext.Provider>
);

export const useSSRContext = () => useContext(SSRContext);
