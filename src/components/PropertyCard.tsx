import { useMemo } from "react";
import { Card } from "@/components/ui/card";
import { ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";
import LazyImage from "@/components/LazyImage";

interface Property {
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
  createdAt?: any;
  createdAtMs?: number;
}

interface PropertyCardProps {
  property: Property;
}

const PropertyCard = ({ property }: PropertyCardProps) => {
  const mainImage = property.images && property.images.length > 0 ? property.images[0] : null;

  const getYear = () => {
    if (property.createdAt?.toDate) {
      return new Date(property.createdAt.toDate()).getFullYear();
    }
    if (property.createdAt?.toMillis) {
      return new Date(property.createdAt.toMillis()).getFullYear();
    }
    if (typeof property.createdAtMs === "number") {
      return new Date(property.createdAtMs).getFullYear();
    }
    return new Date().getFullYear();
  };

  const year = getYear();
  const projectUrl = useMemo(() => `/projects/project/${property.id}`, [property.id]);

  return (
    <Link to={projectUrl} className="block group">
      <Card className="overflow-hidden border-0 bg-transparent transition-all duration-300">
        {/* Image Section */}
        <div className="relative aspect-[4/3] overflow-hidden bg-gray-100 mb-4">
          {mainImage ? (
            <LazyImage
              src={mainImage}
              alt={property.title}
              widthHint={900}
              responsiveWidths={[400, 800, 1200]}
              sizes="(max-width: 768px) 100vw, 896px"
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
              onError={(e) => {
                (e.target as HTMLImageElement).src = "/placeholder.svg";
              }}
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-gray-200">
              <span className="text-gray-400 text-sm">No Image</span>
            </div>
          )}
        </div>

        {/* Content Section - Minimal Design */}
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1 min-w-0">
            <h3 className="text-lg md:text-xl font-semibold text-[#1A1A1A] mb-2 line-clamp-2 group-hover:text-[#333333] transition-colors">
              {property.title}
            </h3>

            <p className="text-sm text-[#666666] font-normal">
              {year} - {property.location}
            </p>
          </div>

          <div className="flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
            <ArrowUpRight className="h-5 w-5 text-[#1A1A1A]" />
          </div>
        </div>
      </Card>
    </Link>
  );
};

export default PropertyCard;
