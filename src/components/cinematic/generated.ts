export interface GeneratedMedia {
  splashVideo: string | null;
  site: Record<string, string>;
  parts: Record<string, string>;
}

export const GENERATED: GeneratedMedia = {
  splashVideo: null,
  site: {},
  parts: {},
};
