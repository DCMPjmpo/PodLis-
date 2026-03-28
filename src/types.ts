export interface PodcastSegment {
  id: string;
  startTime: number;
  endTime: number;
  text: string;
  translation: string;
  isBookmarked: boolean;
  order: number;
}

export interface Podcast {
  id: string;
  title: string;
  audioUrl: string;
  summary: string;
  knowledgePoints: string[];
  segments: PodcastSegment[];
  createdAt: number;
  lastPlayedSegmentId?: string;
}

export interface AppSettings {
  volume: number;
  fontSize: number;
  defaultSpeed: number;
  autoPlayNext: boolean;
  showBilingual: boolean;
}
