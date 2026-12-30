export type ProviderStatus = 'active' | 'pending_review' | 'disabled' | 'error';
export type PlaybackMediaType = 'hls' | 'dash' | 'mp4' | 'official_embed';
export interface ProviderAudit { id:string; displayName:string; baseUrl:string; status:ProviderStatus; playbackStatus:ProviderStatus; documentationUrl:string; integrationMethod:string; authorizationEvidence:string; lastCheckedAt:string; lastHealthCheck:string; notes:string; }
export interface SubtitleTrack { id:string; label:string; language:string; url:string; isDefault?:boolean; }
export interface AudioTrack { id:string; label:string; language:string; isDefault?:boolean; }
export interface QualityOption { id:string; label:string; height?:number; bitrate?:number; }
export interface PlaybackSource { providerId:string; providerName:string; animeId:string; episodeId:string; sourceId:string; mediaType:PlaybackMediaType; playbackType:PlaybackMediaType; playbackUrl:string; embedUrl:string|null; expiresAt:string|null; availableAudioTracks:AudioTrack[]; availableSubtitleTracks:SubtitleTrack[]; availableQualities:QualityOption[]; isAuthorizedForKairo:boolean; sourceLabel:string; attribution:string|null; }
export interface EpisodeItem { id:string; animeId:string; seasonNumber:number; episodeNumber:number; code:string; title:string; synopsis:string|null; durationSeconds:number|null; airDate?:string|null; thumbnail:string|null; hasAuthorizedSource:boolean; metadataSource?:string|null; }
export interface SeasonItem { seasonNumber:number; externalSeasonId?:string|null; title:string; episodeCount:number; }
export interface TrailerInfo { id:string; site:'youtube'|'dailymotion'; embedUrl:string; thumbnail:string|null; }
export interface PlaybackSourcesResponse { animeId:string; episodeId:string; sources:PlaybackSource[]; trailer:TrailerInfo|null; officialLinks:Array<{site:string;url:string}>; emptyReason:string|null; checkedAt:string; }
export interface PlaybackProgressRecord { userId?:string|null; animeId:string; episodeId:string; positionSeconds:number; durationSeconds:number; completed:boolean; updatedAt:string; }
export interface DemoAnimeSummary { id:string; title:string; subtitle:string; synopsis:string; coverImage:string; bannerImage:string; year:number; genres:string[]; episodesCount:number; licenseNote:string; }
