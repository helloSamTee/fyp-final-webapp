import { formatDistanceToNow, format } from "date-fns";
import {
  MessageCircle,
  MapPin,
  Clock,
  AlertTriangle,
  FileText,
  Loader2,
  ExternalLink,
  ShieldCheck,
  Brain,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import type { PublicPostRaw } from "@/services/publicPostsApi";
import type { TimePeriod } from "@/lib/types";
import { filterByTimePeriod } from "@/hooks/useDashboardData";

// --- Props ---
interface PublicPostsSectionProps {
  socialPosts: PublicPostRaw[];
  userReports: PublicPostRaw[];
  loading: boolean;
  error: string | null;
  timePeriod: TimePeriod;
}

// --- Severity badge color ---
function getSeverityVariant(severity?: string) {
  switch (severity) {
    case "confirmed":
    case "danger":
    case "critical":
    case "severe":
      return "destructive";
    case "warning":
    case "moderate":
      return "default";
    default:
      return "secondary";
  }
}

// --- Format timestamp ---
function formatCollectedAt(timestamp: string): string {
  try {
    const date = new Date(timestamp);
    return format(date, "dd MMM yyyy, HH:mm");
  } catch {
    return timestamp;
  }
}

// --- Resolve image URL ---
function resolveImageUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  return /^(https?:|data:)/.test(url)
    ? url
    : `https://floodfyp-user-reports.s3.amazonaws.com/${url}`;
}

// --- Social Media Post Card (Dashboard - Rich) ---
function SocialPostCard({ post }: { post: PublicPostRaw }) {
  const timestamp = post.created_at || post.timestamp || "";
  const relativeTime = timestamp
    ? formatDistanceToNow(new Date(timestamp), { addSuffix: true })
    : "";
  const collectedAt = timestamp ? formatCollectedAt(timestamp) : "";
  const isAuthority = post.is_authority === "true";
  const imageUrls = post.image_urls?.filter((u) => u && u.length > 0) || [];
  const videoThumb = post.video_thumb || null;
  const displayImage = imageUrls[0] || videoThumb;

  return (
    <div className="border-b border-border p-4 last:border-b-0 space-y-2">
      {/* Header: author + badges */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <span className="text-sm font-semibold text-foreground truncate">
            {post.author || "Unknown"}
          </span>
          {isAuthority && (
            <Badge variant="default" className="gap-0.5 shrink-0">
              <ShieldCheck className="size-3" />
              Authority
            </Badge>
          )}
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          {post.severity && (
            <Badge variant={getSeverityVariant(post.severity)} className="capitalize">
              {post.severity}
            </Badge>
          )}
          <Badge variant="outline" className="capitalize">
            {post.platform || "web"}
          </Badge>
        </div>
      </div>

      {/* Content row: text + thumbnail on the side */}
      <div className="flex gap-3">
        <div className="flex-1 min-w-0 space-y-1.5">
          {/* Text content */}
          {post.text && (
            <p className="text-sm text-foreground leading-relaxed">
              {post.text}
            </p>
          )}

          {/* Bedrock reasoning */}
          {post.bedrock_reasoning && (
            <div className="flex items-start gap-1.5 rounded-md bg-muted/50 p-2">
              <Brain className="size-3.5 text-purple-500 shrink-0 mt-0.5" />
              <p className="text-xs text-muted-foreground italic leading-relaxed">
                {post.bedrock_reasoning}
              </p>
            </div>
          )}
        </div>

        {/* Thumbnail on the side */}
        {displayImage && (
          <img
            src={displayImage}
            alt="Post media"
            className="w-20 h-20 object-cover rounded-md border border-border shrink-0"
          />
        )}
      </div>

      {/* Footer: timestamp + location + link */}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
        <span className="flex items-center gap-1">
          <Clock className="size-3" />
          <time dateTime={timestamp}>{relativeTime}</time>
          <span className="text-muted-foreground/60">({collectedAt})</span>
        </span>
        {post.extracted_location && (
          <span className="flex items-center gap-1">
            <MapPin className="size-3" />
            {post.extracted_location}
          </span>
        )}
        {post.post_url && (
          <a
            href={post.post_url}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1 text-primary hover:underline"
          >
            <ExternalLink className="size-3" />
            Source
          </a>
        )}
      </div>
    </div>
  );
}

// --- User Report Card (Dashboard - Rich) ---
function UserReportCard({ report }: { report: PublicPostRaw }) {
  const timestamp = report.timestamp || report.created_at || "";
  const relativeTime = timestamp
    ? formatDistanceToNow(new Date(timestamp), { addSuffix: true })
    : "";
  const collectedAt = timestamp ? formatCollectedAt(timestamp) : "";
  const imageUrl = resolveImageUrl(report.imageUrl);

  return (
    <div className="border-b border-border p-4 last:border-b-0 space-y-2">
      {/* Header: location + severity */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <MapPin className="size-3.5 shrink-0 text-muted-foreground" />
          <span className="text-sm font-semibold text-foreground truncate">
            {report.landmark || report.district || "Unknown Location"}
          </span>
        </div>
        {report.severity && (
          <Badge variant={getSeverityVariant(report.severity)} className="capitalize shrink-0">
            <AlertTriangle className="size-3 mr-0.5" />
            {report.severity}
          </Badge>
        )}
      </div>

      {/* Content row: description + thumbnail on the side */}
      <div className="flex gap-3">
        <div className="flex-1 min-w-0 space-y-1.5">
          {/* Description */}
          {report.description && report.description.trim() && (
            <p className="text-sm text-foreground leading-relaxed">
              {report.description}
            </p>
          )}

          {/* Moderation reasoning */}
          {report.moderation?.reason && (
            <div className="flex items-start gap-1.5 rounded-md bg-muted/50 p-2">
              <Brain className="size-3.5 text-purple-500 shrink-0 mt-0.5" />
              <p className="text-xs text-muted-foreground italic leading-relaxed">
                {report.moderation.reason}
              </p>
            </div>
          )}
        </div>

        {/* Thumbnail on the side */}
        {imageUrl && (
          <img
            src={imageUrl}
            alt={`Flood report from ${report.district}`}
            className="w-20 h-20 object-cover rounded-md border border-border shrink-0"
          />
        )}
      </div>

      {/* Footer: collected time + reporter */}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
        <span className="flex items-center gap-1">
          <Clock className="size-3" />
          <time dateTime={timestamp}>{relativeTime}</time>
          <span className="text-muted-foreground/60">({collectedAt})</span>
        </span>
        {report.fullName && (
          <span>Reported by {report.fullName}</span>
        )}
        {report.state && (
          <span className="flex items-center gap-1">
            <MapPin className="size-3" />
            {report.state}
          </span>
        )}
      </div>
    </div>
  );
}

// --- Main Component ---
export function PublicPostsSection({
  socialPosts,
  userReports,
  loading,
  error,
  timePeriod,
}: PublicPostsSectionProps) {
  const filteredSocialPosts = filterByTimePeriod(
    socialPosts.map((post) => ({
      ...post,
      timestamp: post.created_at || post.timestamp || new Date().toISOString(),
    })),
    timePeriod
  );

  const filteredUserReports = filterByTimePeriod(
    userReports.map((report) => ({
      ...report,
      timestamp: report.timestamp || report.created_at || new Date().toISOString(),
    })),
    timePeriod
  );

  return (
    <Card>
      <CardHeader className="border-b">
        <CardTitle className="flex items-center gap-2">
          <FileText className="size-4 text-muted-foreground" />
          Public Reports & Social Media
        </CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        {loading && (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="size-5 animate-spin text-muted-foreground" />
            <span className="ml-2 text-sm text-muted-foreground">
              Loading public posts...
            </span>
          </div>
        )}

        {!loading && error && (
          <div className="flex items-center justify-center py-8 text-destructive">
            <AlertTriangle className="size-5 mr-2" />
            <span className="text-sm">{error}</span>
          </div>
        )}

        {!loading && !error && (
          <Tabs defaultValue="user_reports" className="w-full">
            <TabsList className="w-full rounded-none border-b">
              <TabsTrigger value="user_reports" className="flex-1 gap-1.5">
                <MapPin className="size-3.5" />
                User Reports ({filteredUserReports.length})
              </TabsTrigger>
              <TabsTrigger value="social_media" className="flex-1 gap-1.5">
                <MessageCircle className="size-3.5" />
                Social Media ({filteredSocialPosts.length})
              </TabsTrigger>
            </TabsList>

            <TabsContent value="user_reports" className="mt-0">
              {filteredUserReports.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-8 text-muted-foreground">
                  <MapPin className="size-8 mb-2 opacity-50" />
                  <p className="text-sm">No user reports found</p>
                </div>
              ) : (
                <div className="max-h-[600px] overflow-y-auto">
                  {filteredUserReports.map((report) => (
                    <UserReportCard key={report.id} report={report} />
                  ))}
                </div>
              )}
            </TabsContent>

            <TabsContent value="social_media" className="mt-0">
              {filteredSocialPosts.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-8 text-muted-foreground">
                  <MessageCircle className="size-8 mb-2 opacity-50" />
                  <p className="text-sm">No social media posts found</p>
                </div>
              ) : (
                <div className="max-h-[600px] overflow-y-auto">
                  {filteredSocialPosts.map((post) => (
                    <SocialPostCard key={post.post_id || post.id} post={post} />
                  ))}
                </div>
              )}
            </TabsContent>
          </Tabs>
        )}
      </CardContent>
    </Card>
  );
}
