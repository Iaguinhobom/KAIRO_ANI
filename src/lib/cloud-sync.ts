import {collection,doc,getDocs,setDoc} from 'firebase/firestore';
import {auth,db} from './firebase';
import type {PlaybackProgressRecord} from '../types/player';
export async function fetchAnimeCloudPlaybackProgress(animeId:string):Promise<Record<string,PlaybackProgressRecord>>{const user=auth.currentUser;if(!user)return{};const snap=await getDocs(collection(db,'users',user.uid,'playbackProgress'));const result:Record<string,PlaybackProgressRecord>={};for(const item of snap.docs){const data=item.data() as PlaybackProgressRecord;if(data.animeId===animeId)result[data.episodeId]=data;}return result;}
export async function saveCloudPlaybackProgress(record:PlaybackProgressRecord):Promise<void>{const user=auth.currentUser;if(!user)return;const id=`${record.animeId}__${record.episodeId}`.replace(/[^a-zA-Z0-9_-]/g,'_').slice(0,128);await setDoc(doc(db,'users',user.uid,'playbackProgress',id),{...record,ownerUid:user.uid,updatedAt:new Date().toISOString()},{merge:true});}
