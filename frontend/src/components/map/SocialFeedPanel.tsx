import { useEffect } from "react";
import { formatDistanceToNow } from "date-fns";
import {
  MessageCircle,
  ChevronRight,
  ChevronLeft,
  ExternalLink,
  ShieldCheck,
  MapPin,
  X,
  HelpCircle,
} from "lucide-react";
import type { PublicPostRaw } from "@/services/publicPostsApi";
import { useI18n } from "@/hooks/useI18n";
import { useIsMobile } from "@/hooks/use-mobile";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Drawer,
  DrawerTrigger,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import {
  Popover,
  PopoverTrigger,
  PopoverContent,
} from "@/components/ui/popover";
import { useState } from "react";

// --- Props ---
export interface SocialFeedPanelProps {
  posts: PublicPostRaw[];
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  selectedDistrictName?: string | null;
  onResetDistrict?: () => void;
}

// --- Helpers for time-based styling ---
function getHoursAgo(timestamp: string): number {
  if (!timestamp) return 0;
  const postTime = new Date(timestamp).getTime();
  const now = Date.now();
  return Math.floor((now - postTime) / (1000 * 60 * 60));
}

function isCurrentHourPost(timestamp: string): boolean {
  return getHoursAgo(timestamp) < 1;
}

// --- Helper: extract district label from district_id like "MELAKA#BEMBAN" → "Bemban" ---
function formatDistrictLabel(districtId: string): string {
  const parts = districtId.split("#");
  const name = parts.length > 1 ? parts[1] : parts[0];
  return name
    .split(" ")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(" ");
}

// --- Deduplicate posts by post_id and collect all districts ---
export interface DeduplicatedPost extends PublicPostRaw {
  districts: string[]; // all district_ids this post is associated with
}

function deduplicatePosts(posts: PublicPostRaw[]): DeduplicatedPost[] {
  const map = new Map<string, DeduplicatedPost>();

  for (const post of posts) {
    const key = post.post_id || post.id || crypto.randomUUID();
    const existing = map.get(key);
    if (existing) {
      // Add district if not already present
      if (post.district_id && !existing.districts.includes(post.district_id)) {
        existing.districts.push(post.district_id);
      }
    } else {
      map.set(key, {
        ...post,
        districts: post.district_id ? [post.district_id] : [],
      });
    }
  }

  return Array.from(map.values());
}

// --- "Why this helps" info popover ---
function SocialFeedInfoTooltip({ t }: { t: (key: string) => string }) {
  return (
    <Popover>
      <PopoverTrigger
        aria-label={t("social.whyHelp.title")}
        className="inline-flex items-center justify-center rounded-full p-0.5 text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <HelpCircle className="size-3.5" />
      </PopoverTrigger>
      <PopoverContent side="left" sideOffset={8} className="w-72 p-4 text-left">
        <p className="font-semibold text-sm mb-3">{t("social.whyHelp.title")}</p>
        <ul className="space-y-2.5 text-xs text-muted-foreground list-none">
          <li className="flex gap-2">
            <span className="mt-0.5 shrink-0 text-primary">📡</span>
            <span>{t("social.whyHelp.sources")}</span>
          </li>
          <li className="flex gap-2">
            <span className="mt-0.5 shrink-0 text-primary">🤖</span>
            <span>{t("social.whyHelp.verification")}</span>
          </li>
          <li className="flex gap-2">
            <span className="mt-0.5 shrink-0 text-primary">🌊</span>
            <span>{t("social.whyHelp.impact")}</span>
          </li>
        </ul>
      </PopoverContent>
    </Popover>
  );
}

// --- Post Card (Rich) ---
function PostCard({ post }: { post: DeduplicatedPost }) {
  const timestamp = post.created_at || post.timestamp || "";
  const relativeTime = timestamp
    ? formatDistanceToNow(new Date(timestamp), { addSuffix: true })
    : "";
  const isAuthority = post.is_authority === "true";
  const imageUrls = post.image_urls?.filter((u) => u && u.length > 0) || [];
  const videoThumb = post.video_thumb || null;
  const displayImage = imageUrls[0] || videoThumb;
  const textContent = post.text || post.content || post.description || "";

  const isCurrent = isCurrentHourPost(timestamp);
  const hoursAgo = getHoursAgo(timestamp);

  return (
    <div
      className={`border-b border-border p-3 last:border-b-0 space-y-1.5 ${
        isCurrent ? "bg-background" : "bg-muted/50"
      }`}
    >
      {/* Header: author + badges */}
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-medium text-foreground truncate">
          {post.author || post.fullName || "Unknown"}
        </span>
        <div className="flex items-center gap-1 shrink-0">
          {!isCurrent && (
            <Badge variant="secondary" className="text-[10px] px-1.5 py-0 text-muted-foreground">
              {hoursAgo === 1 ? "1 hour ago" : `${hoursAgo} hours ago`}
            </Badge>
          )}
          {isAuthority && (
            <Badge variant="default" className="gap-0.5 text-[10px] px-1.5 py-0">
              <ShieldCheck className="size-2.5" />
              Authority
            </Badge>
          )}
          <Badge variant="outline" className="capitalize text-[10px] px-1.5 py-0">
            {post.platform || "web"}
          </Badge>
        </div>
      </div>

      {/* Content row: text + thumbnail */}
      <div className="flex gap-2">
        <div className="flex-1 min-w-0">
          {textContent && (
            <p className="text-xs text-muted-foreground leading-relaxed line-clamp-3">
              {textContent}
            </p>
          )}
        </div>
        {displayImage && (
          <img
            src={displayImage}
            alt="Post media"
            className="w-14 h-14 object-cover rounded border border-border shrink-0"
          />
        )}
      </div>

      {/* Bedrock reasoning */}
      {post.bedrock_reasoning && (
        <p className="text-[10px] text-muted-foreground/80 italic bg-muted/40 rounded px-2 py-1">
          {post.bedrock_reasoning}
        </p>
      )}

      {/* Districts */}
      {post.districts.length > 0 && (
        <div className="flex flex-wrap items-center gap-1">
          <MapPin className="size-3 text-muted-foreground shrink-0" />
          {post.districts.map((d) => (
            <Badge
              key={d}
              variant="outline"
              className="text-[10px] px-1.5 py-0 text-muted-foreground"
            >
              {formatDistrictLabel(d)}
            </Badge>
          ))}
        </div>
      )}

      {/* Footer */}
      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] text-muted-foreground">
        <time dateTime={timestamp}>{relativeTime}</time>
        {post.extracted_location && (
          <span className="flex items-center gap-0.5">
            <MapPin className="size-2.5" />
            {post.extracted_location}
          </span>
        )}
        {post.post_url && (
          <a
            href={post.post_url}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-0.5 text-primary hover:underline"
          >
            <ExternalLink className="size-2.5" />
            Link
          </a>
        )}
      </div>
    </div>
  );
}

// --- Post List ---
function PostList({ posts, emptyMessage }: { posts: DeduplicatedPost[]; emptyMessage: string }) {
  const sorted = [...posts].sort((a, b) => {
    const timeA = new Date(a.created_at || a.timestamp || 0).getTime();
    const timeB = new Date(b.created_at || b.timestamp || 0).getTime();
    return timeB - timeA;
  });

  if (sorted.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-8 text-muted-foreground">
        <MessageCircle className="size-8 mb-2 opacity-50" />
        <p className="text-sm">{emptyMessage}</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col">
      {sorted.map((post) => (
        <PostCard key={post.post_id || post.id} post={post} />
      ))}
    </div>
  );
}

// --- Desktop Sidebar Panel ---
function DesktopPanel({
  posts,
  isCollapsed,
  onToggleCollapse,
  selectedDistrictName,
  onResetDistrict,
  t,
}: {
  posts: DeduplicatedPost[];
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  selectedDistrictName?: string | null;
  onResetDistrict?: () => void;
  t: (key: string) => string;
}) {
  return (
    <div className="relative flex-shrink-0">
      <Button
        variant="outline"
        size="icon-sm"
        className="absolute -left-3.5 top-4 z-10 rounded-full shadow-md"
        onClick={onToggleCollapse}
        aria-label={isCollapsed ? t("social.expand") : t("social.collapse")}
      >
        {isCollapsed ? (
          <ChevronLeft className="size-4" />
        ) : (
          <ChevronRight className="size-4" />
        )}
      </Button>

      <div
        className={`h-full border-l border-border bg-background transition-all duration-300 overflow-hidden ${
          isCollapsed ? "w-0" : "w-80"
        }`}
      >
        <div className="flex h-full w-80 flex-col">
          <div className="flex items-center gap-2 border-b border-border px-4 py-3">
            <MessageCircle className="size-4 text-primary" />
            <h2 className="text-sm font-semibold">{t("social.title")}</h2>
            <Badge variant="secondary" className="ml-auto text-[10px]">
              {posts.length}
            </Badge>
            <SocialFeedInfoTooltip t={t} />
          </div>

          {/* District filter indicator */}
          {selectedDistrictName && (
            <div className="flex items-center gap-2 border-b border-border px-4 py-2 bg-muted/30">
              <MapPin className="size-3 text-muted-foreground" />
              <span className="text-xs text-muted-foreground flex-1 truncate">
                Showing: <span className="font-medium text-foreground">{selectedDistrictName}</span>
              </span>
              {onResetDistrict && (
                <Button
                  variant="ghost"
                  size="icon-sm"
                  className="size-5 rounded-full"
                  onClick={onResetDistrict}
                  aria-label="Show all districts"
                >
                  <X className="size-3" />
                </Button>
              )}
            </div>
          )}

          <div className="flex-1 overflow-y-auto">
            <PostList posts={posts} emptyMessage={t("social.noPosts")} />
          </div>
        </div>
      </div>
    </div>
  );
}

// --- Mobile Drawer Panel ---
function MobilePanel({
  posts,
  selectedDistrictName,
  onResetDistrict,
  t,
}: {
  posts: DeduplicatedPost[];
  selectedDistrictName?: string | null;
  onResetDistrict?: () => void;
  t: (key: string) => string;
}) {
  const [open, setOpen] = useState(false);

  return (
    <Drawer open={open} onOpenChange={setOpen} direction="bottom">
      <DrawerTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className="fixed bottom-20 right-4 z-50 min-h-11 min-w-11 gap-1.5 shadow-lg"
        >
          <MessageCircle className="size-4" />
          <span>{t("social.title")}</span>
        </Button>
      </DrawerTrigger>
      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle className="flex items-center gap-2">
            <MessageCircle className="size-4 text-primary" />
            {t("social.title")}
            <SocialFeedInfoTooltip t={t} />
          </DrawerTitle>
        </DrawerHeader>
        {/* District filter indicator */}
        {selectedDistrictName && (
          <div className="flex items-center gap-2 border-b border-border px-4 py-2 bg-muted/30">
            <MapPin className="size-3 text-muted-foreground" />
            <span className="text-xs text-muted-foreground flex-1 truncate">
              Showing: <span className="font-medium text-foreground">{selectedDistrictName}</span>
            </span>
            {onResetDistrict && (
              <Button
                variant="ghost"
                size="icon-sm"
                className="size-5 rounded-full"
                onClick={onResetDistrict}
                aria-label="Show all districts"
              >
                <X className="size-3" />
              </Button>
            )}
          </div>
        )}
        <div className="max-h-[60vh] overflow-y-auto px-4 pb-4">
          <PostList posts={posts} emptyMessage={t("social.noPosts")} />
        </div>
      </DrawerContent>
    </Drawer>
  );
}

// --- Main Component ---
export function SocialFeedPanel({
  posts: initialPosts,
  isCollapsed,
  onToggleCollapse,
  selectedDistrictName,
  onResetDistrict,
}: SocialFeedPanelProps) {
  const { t } = useI18n();
  const isMobile = useIsMobile();
  const [posts, setPosts] = useState<DeduplicatedPost[]>(() => deduplicatePosts(initialPosts));

  useEffect(() => {
    setPosts(deduplicatePosts(initialPosts));
  }, [initialPosts]);

  if (isMobile) {
    return (
      <MobilePanel
        posts={posts}
        selectedDistrictName={selectedDistrictName}
        onResetDistrict={onResetDistrict}
        t={t}
      />
    );
  }

  return (
    <DesktopPanel
      posts={posts}
      isCollapsed={isCollapsed}
      onToggleCollapse={onToggleCollapse}
      selectedDistrictName={selectedDistrictName}
      onResetDistrict={onResetDistrict}
      t={t}
    />
  );
}
