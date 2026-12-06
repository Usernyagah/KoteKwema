import { useState, useEffect, useMemo } from "react";
import { collection, query, where, orderBy, onSnapshot } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { format } from "date-fns";
import { ChevronRight, Calendar, User, Tag } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import LazyImage from "@/components/LazyImage";
import { getOptimizedImageUrl, getResponsiveSrcSet } from "@/utils/cloudinary";
import { getClientInitialData, useSSRContext } from "@/context/SSRContext";

interface NewsArticle {
    id: string;
    title: string;
    summary: string;
    content: string;
    author?: string;
    category?: string;
    imageUrl?: string;
    published: boolean;
    publishedDate?: any;
    createdAt?: any;
    publishedDateMs?: number;
    createdAtMs?: number;
}

const formatArticleDate = (article: NewsArticle, pattern: string) => {
    if (article.publishedDate?.toDate) {
        return format(article.publishedDate.toDate(), pattern);
    }
    if (typeof article.publishedDateMs === "number") {
        return format(new Date(article.publishedDateMs), pattern);
    }
    if (article.createdAt?.toDate) {
        return format(article.createdAt.toDate(), pattern);
    }
    if (typeof article.createdAtMs === "number") {
        return format(new Date(article.createdAtMs), pattern);
    }
    return "";
};

const filterNewsBySubtopic = (items: NewsArticle[], subtopic: string) => {
    const categories = subtopic === "announcements"
        ? ["News", "Architecture", "Firm", "Update"]
        : ["Awards", "Recognition", "Honor", "Competition"];

    return items.filter((item) => {
        if (item.published !== true) return false;
        const category = (item.category || "").toLowerCase();
        if (subtopic === "announcements") {
            const awardKeywords = ["award", "recognition", "honor", "competition"];
            const isAward = awardKeywords.some((kw) => category.includes(kw));
            return !isAward || categories.some((cat) => category.includes(cat.toLowerCase()));
        }
        if (subtopic === "all" || !subtopic) return true;
        return categories.some((cat) => category.includes(cat.toLowerCase()));
    });
};

interface NewsListProps {
    subtopic: string; // 'announcements' or 'news-awards'
}

const NewsList = ({ subtopic }: NewsListProps) => {
    const { initialData } = useSSRContext();
    const seededArticles = useMemo(() => {
        const source = initialData?.news ?? getClientInitialData()?.news;
        if (!source) return null;
        return filterNewsBySubtopic(source, subtopic);
    }, [initialData, subtopic]);

    const [articles, setArticles] = useState<NewsArticle[]>(seededArticles ?? []);
    const [isLoading, setIsLoading] = useState(!seededArticles);
    const [selectedArticle, setSelectedArticle] = useState<NewsArticle | null>(null);

    useEffect(() => {
        if (!db) {
            setIsLoading(false);
            return;
        }

        // Determine filter categories based on subtopic
        // For Firm Announcements, we show 'News' or 'Architecture'
        // For News Awards & Recognition, we show 'Awards'
        const categories = subtopic === "announcements"
            ? ["News", "Architecture", "Firm", "Update"]
            : ["Awards", "Recognition", "Honor", "Competition"];

        const q = query(
            collection(db, "news"),
            orderBy("createdAt", "desc")
        );

        const unsubscribe = onSnapshot(q, (snapshot) => {
            const articlesData: NewsArticle[] = [];
            snapshot.forEach((doc) => {
                const data = doc.data();

                // Filter by published status client-side to avoid index requirements
                if (data.published !== true) return;

                const category = (data.category || "").toLowerCase();

                // If on announcements page, show everything that isn't specifically an "award"
                // OR show items that match general announcement keywords
                // This ensures "General" or uncategorized news still appears.
                let matchesCategory = false;
                if (subtopic === "announcements") {
                    const awardKeywords = ["award", "recognition", "honor", "competition"];
                    const isAward = awardKeywords.some(kw => category.includes(kw));
                    matchesCategory = !isAward || categories.some(cat => category.includes(cat.toLowerCase()));
                } else {
                    matchesCategory = categories.some(cat =>
                        category.includes(cat.toLowerCase())
                    );
                }

                if (matchesCategory || subtopic === "all" || !subtopic) {
                    articlesData.push({
                        ...data,
                        id: doc.id,
                    } as NewsArticle);
                }
            });
            setArticles(articlesData);
            setIsLoading(false);
        });

        return () => unsubscribe();
    }, [subtopic]);

    if (isLoading) {
        return (
            <div className="py-12">
                <p className="text-lg text-[#1A1A1A] font-light italic">Gathering insights...</p>
            </div>
        );
    }

    if (articles.length === 0) {
        return (
            <div className="py-12 border-t border-[#E5E5E5]">
                <h3 className="text-xl md:text-2xl font-light text-black mb-4">No Recent Updates</h3>
                <p className="text-base md:text-lg text-[#4A4A4A] font-light leading-relaxed max-w-2xl">
                    We haven't posted any updates in this category recently. Check back soon for news on our latest projects and milestones.
                </p>
            </div>
        );
    }

    return (
        <div className="space-y-16 md:space-y-24 mt-12">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-16">
                {articles.map((article) => (
                    <article
                        key={article.id}
                        className="group flex flex-col cursor-pointer animate-in fade-in slide-in-from-bottom-4 duration-700"
                        onClick={() => setSelectedArticle(article)}
                    >
                        {/* Image Container */}
                        <div className="relative aspect-[16/10] w-full overflow-hidden bg-gray-100 mb-6">
                            {article.imageUrl ? (
                                <LazyImage
                                    src={article.imageUrl}
                                    alt={article.title}
                                    widthHint={800}
                                    responsiveWidths={[400, 800, 1200]}
                                    sizes="(max-width: 768px) 100vw, 560px"
                                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 ease-out"
                                />
                            ) : (
                                <div className="w-full h-full flex items-center justify-center text-gray-300">
                                    <span className="text-[10px] uppercase tracking-[0.3em]">No Image</span>
                                </div>
                            )}
                            <div className="absolute top-4 left-4">
                                <Badge className="bg-white/90 text-black rounded-none border-none text-[9px] uppercase tracking-[0.2em] font-light px-3 py-1 shadow-sm">
                                    {article.category || "News"}
                                </Badge>
                            </div>
                        </div>

                        {/* Text Content */}
                        <div className="flex-1 flex flex-col">
                            <div className="flex items-center gap-4 text-[10px] uppercase tracking-[0.15em] text-[#666666] mb-4 font-light">
                                <span>{formatArticleDate(article, "MMM d, yyyy")}</span>
                                <span className="w-1 h-1 bg-gray-300 rounded-full" />
                                <span>{article.author || "Kote Kwema"}</span>
                            </div>

                            <h3 className="text-xl md:text-2xl font-light text-black mb-4 group-hover:text-gray-600 transition-colors leading-tight">
                                {article.title}
                            </h3>

                            <p className="text-sm md:text-base text-[#4A4A4A] font-light leading-relaxed line-clamp-3 mb-6">
                                {article.summary}
                            </p>

                            <div className="mt-auto flex items-center text-[10px] uppercase tracking-[0.2em] font-medium text-black">
                                Read Full Article
                                <ChevronRight size={14} className="ml-1 group-hover:translate-x-1 transition-transform" />
                            </div>
                        </div>
                    </article>
                ))}
            </div>

            {/* Detailed Article Dialog */}
            <Dialog open={!!selectedArticle} onOpenChange={() => setSelectedArticle(null)}>
                <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto rounded-none border-black p-0">
                    {selectedArticle && (
                        <div className="flex flex-col">
                            {selectedArticle.imageUrl && (
                                <div className="aspect-[21/9] w-full overflow-hidden">
                                    <img
                                        src={getOptimizedImageUrl(selectedArticle.imageUrl, { width: 1400, crop: "limit", quality: "auto", format: "auto" })}
                                        srcSet={getResponsiveSrcSet(selectedArticle.imageUrl, [600, 1000, 1400])}
                                        sizes="(max-width: 768px) 100vw, 896px"
                                        alt={selectedArticle.title}
                                        className="w-full h-full object-cover"
                                        decoding="async"
                                    />
                                </div>
                            )}

                            <div className="p-6 md:p-12 lg:p-16">
                                <div className="max-w-3xl mx-auto">
                                    <div className="flex items-center gap-2 mb-6">
                                        <Badge variant="outline" className="rounded-none border-black uppercase tracking-[0.2em] font-light text-[10px] px-3">
                                            {selectedArticle.category || "News"}
                                        </Badge>
                                    </div>

                                    <h2 className="text-3xl md:text-4xl lg:text-5xl font-light text-black mb-8 leading-tight">
                                        {selectedArticle.title}
                                    </h2>

                                    <div className="flex flex-wrap items-center gap-6 text-[10px] md:text-xs text-gray-500 uppercase tracking-widest border-y border-gray-100 py-6 mb-10">
                                        <div className="flex items-center gap-2">
                                            <User size={12} strokeWidth={1.5} className="text-black" />
                                            <span>{selectedArticle.author || "Kote Kwema Staff"}</span>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <Calendar size={12} strokeWidth={1.5} className="text-black" />
                                            <span>{formatArticleDate(selectedArticle, "MMMM d, yyyy")}</span>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <Tag size={12} strokeWidth={1.5} className="text-black" />
                                            <span>Studio Updates</span>
                                        </div>
                                    </div>

                                    <div className="prose prose-sm md:prose-lg max-w-none">
                                        <p className="text-lg md:text-xl font-light text-gray-800 mb-10 leading-relaxed italic border-l-2 border-black pl-8">
                                            {selectedArticle.summary}
                                        </p>
                                        <div className="whitespace-pre-wrap font-light text-gray-700 leading-relaxed text-base md:text-lg">
                                            {selectedArticle.content}
                                        </div>
                                    </div>

                                    <div className="mt-16 pt-8 border-t border-gray-100 flex justify-between items-center">
                                        <span className="text-[10px] uppercase tracking-widest text-gray-400">© Kote Kwema Architecture</span>
                                        <button
                                            onClick={() => setSelectedArticle(null)}
                                            className="text-[10px] uppercase tracking-widest font-bold hover:underline"
                                        >
                                            Close Article
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}
                </DialogContent>
            </Dialog>
        </div>
    );
};

export default NewsList;
