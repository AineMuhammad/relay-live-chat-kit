/** Wire format shared by the API, the dashboard and the embeddable widget. */
export type MessageAuthor = "visitor" | "agent" | "system";

export interface ChatMessage {
  id: string;
  seq: number;
  author: MessageAuthor;
  authorName: string | null;
  body: string;
  clientId: string | null;
  createdAt: string;
}

export type WidgetPosition = "bottom-right" | "bottom-left";

export interface WidgetConfig {
  siteName: string;
  color: string;
  position: WidgetPosition;
  greeting: string;
}
