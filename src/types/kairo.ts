import type { TrailerInfo } from './player';
export type MediaType='ANIME'|'MANGA';
export type MediaFormat='TV'|'TV_SHORT'|'MOVIE'|'SPECIAL'|'OVA'|'ONA'|'MUSIC'|'MANGA'|'NOVEL'|'ONE_SHOT';
export type MediaSubtype='TV'|'MOVIE'|'OVA'|'ONA'|'SPECIAL'|'MANGA'|'MANHWA'|'MANHUA'|'NOVEL'|'ONE_SHOT';
export type MediaStatus='FINISHED'|'RELEASING'|'NOT_YET_RELEASED'|'CANCELLED'|'HIATUS';
export type MediaSeason='WINTER'|'SPRING'|'SUMMER'|'FALL';
export type ProviderName='ANILIST'|'OMEGATECH';
export type LibraryStatus='ACTIVE'|'COMPLETED'|'PLANNING'|'PAUSED'|'DROPPED';
export interface FuzzyDate {year:number|null;month:number|null;day:number|null;}
export interface ExternalLinkItem {id:string;site:string;url:string;type:'STREAMING'|'INFO'|'SOCIAL'|'OTHER';isOfficialCandidate:boolean;}
export interface CharacterItem {id:number;name:string;nativeName:string|null;image:string|null;role:string;voiceActor?:{name:string;language:string;image:string|null}|null;}
export interface StaffItem {id:number;name:string;role:string;image:string|null;}
export interface RelationItem {id:number;mediaType:MediaType;relationType:string;titleRomaji:string;titleEnglish:string|null;coverImage:string|null;format:string|null;seasonYear:number|null;averageScore:number|null;}
export interface RecommendationItem {id:number;mediaType:MediaType;titleRomaji:string;titleEnglish:string|null;coverImage:string|null;format:string|null;seasonYear:number|null;averageScore:number|null;rating:number|null;}
export interface BaseTitle {id:number;uid:string;mediaType:MediaType;subtype:MediaSubtype;titleRomaji:string;titleEnglish:string|null;titleNative:string|null;alternativeTitles:string[];description:string|null;coverImage:string|null;bannerImage:string|null;accentColor:string|null;genres:string[];tags:string[];status:MediaStatus|null;format:MediaFormat|null;countryOfOrigin:string|null;season:MediaSeason|null;seasonYear:number|null;startDate:FuzzyDate|null;endDate:FuzzyDate|null;averageScore:number|null;meanScore:number|null;popularity:number|null;favourites:number|null;sourceProvider:ProviderName;externalIds:{anilist?:number|null;mal?:number|null;kitsu?:number|null};externalLinks:ExternalLinkItem[];nextAiringEpisode?:{episode:number;airingAt:number;timeUntilAiring:number}|null;lastSyncedAt:string;}
export interface AnimeTitle extends BaseTitle {mediaType:'ANIME';episodesTotal:number|null;durationMinutes:number|null;studios:string[];}
export interface MangaTitle extends BaseTitle {mediaType:'MANGA';chaptersTotal:number|null;volumesTotal:number|null;authors:string[];}
export type Title=AnimeTitle|MangaTitle;
export interface TitleDetail {title:Title;characters:CharacterItem[];staff:StaffItem[];relations:RelationItem[];recommendations:RecommendationItem[];trailer?:TrailerInfo|null;}
export interface AiringScheduleItem {id:number;airingAt:number;episode:number;media:AnimeTitle;}
export interface PageInfo {currentPage:number;hasNextPage:boolean;lastPage:number;perPage:number;total:number;}
export interface CatalogResponse {items:Title[];pageInfo:PageInfo;provider:ProviderName;fallbackUsed:boolean;fetchedAt:string;}
export interface HomeResponse {hero:AnimeTitle|null;trendingAnime:AnimeTitle[];currentSeason:AnimeTitle[];trendingManga:MangaTitle[];discoverPicks:Title[];seasonLabel:{season:MediaSeason;year:number};provider:ProviderName;fallbackUsed:boolean;fetchedAt:string;}
export interface LibraryEntry {uid:string;provider:ProviderName;externalId:number;mediaType:MediaType;subtype:MediaSubtype;titleRomaji:string;titleEnglish:string|null;titleNative:string|null;coverImage:string|null;genres:string[];format:MediaFormat|null;mediaStatus:MediaStatus|null;averageScore:number|null;status:LibraryStatus;progress:number;totalKnown:number|null;personalScore:number|null;startedAt:string|null;completedAt:string|null;notes:string;isFavorite:boolean;updatedAt:string;createdAt:string;}
export interface CustomList {id:string;name:string;description:string;visibility:'PRIVATE'|'PUBLIC';itemUids:string[];createdAt:string;updatedAt:string;}
export interface UserProfile {displayName:string;username:string;bio:string;visibility:'PRIVATE'|'PUBLIC';preferredGenres:string[];timezone:string;showJapaneseTitles:boolean;createdAt:string;}
export interface CatalogFilters {type:MediaType;q?:string;genre?:string;year?:number|'';season?:MediaSeason|'';format?:string;status?:MediaStatus|'';origin?:string;sort?:'POPULARITY_DESC'|'SCORE_DESC'|'TRENDING_DESC'|'START_DATE_DESC';minScore?:number|'';page?:number;perPage?:number;}
