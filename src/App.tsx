import { Component, useState, type ErrorInfo, type ReactNode } from 'react';
import { useHashRoute } from './hooks/useHashRoute';
import { useLibrary } from './hooks/useLibrary';
import { useFirebaseSync } from './hooks/useFirebaseSync';
import { Header } from './components/navigation/Header';
import { MobileNav } from './components/navigation/MobileNav';
import { Footer } from './components/navigation/Footer';
import { HomePage } from './features/home/HomePage';
import { CatalogPage } from './features/catalog/CatalogPage';
import { DetailPage } from './features/detail/DetailPage';
import { CalendarPage } from './features/calendar/CalendarPage';
import { LibraryPage } from './features/library/LibraryPage';
import { RankingsPage } from './features/rankings/RankingsPage';
import { ProfilePage } from './features/profile/ProfilePage';
import { WatchPage } from './features/watch/WatchPage';

class AppErrorBoundary extends Component<{children:ReactNode},{hasError:boolean}>{
 constructor(props:{children:ReactNode}){super(props);this.state={hasError:false};}
 static getDerivedStateFromError():{hasError:boolean}{return{hasError:true};}
 componentDidCatch(error:Error,info:ErrorInfo){console.error('[KAIRO] render error:',error.message,info.componentStack);}
 render(){if(this.state.hasError)return <div className="min-h-screen bg-[#111323] text-[#E6E3F0] flex flex-col items-center justify-center p-6 text-center gap-4"><h1 className="font-display text-2xl font-bold">Algo saiu do esperado</h1><p className="text-sm text-[#A7A5B8] max-w-md">Ocorreu um erro inesperado ao renderizar esta tela. Recarregue a página para continuar.</p><button type="button" onClick={()=>window.location.reload()} className="h-11 px-6 rounded-lg bg-[#8065D9] hover:bg-[#9078E5] text-white text-sm font-medium">Recarregar KAIRO</button></div>;return this.props.children;}
}

export default function App(){
 const {route,navigate}=useHashRoute();const library=useLibrary();const cloudSync=useFirebaseSync({entries:library.entries,customLists:library.customLists,profile:library.profile,onApplyMergedEntries:library.replaceEntries,onApplyCloudLists:library.replaceCustomLists,onApplyCloudProfile:library.updateProfile});const [mobileMenuOpen,setMobileMenuOpen]=useState(false);
 const handleGlobalSearch=(q:string)=>navigate({name:'discover',q:q||undefined});
 return <AppErrorBoundary><div className="min-h-screen flex flex-col bg-[#111323] text-[#E6E3F0]"><Header route={route} onNavigate={navigate} onOpenMobileMenu={()=>setMobileMenuOpen(true)} onSubmitSearch={handleGlobalSearch} displayName={library.profile.displayName}/><main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
 {route.name==='home'&&<HomePage entries={library.entries} preferredGenres={library.profile.preferredGenres} getEntry={library.getEntry} onNavigate={navigate} onToggleFavorite={library.toggleFavorite} onStepProgress={library.stepProgress}/>}
 {route.name==='discover'&&<CatalogPage mode="discover" initialGenre={route.genre} initialQuery={route.q} entries={library.entries} preferredGenres={library.profile.preferredGenres} getEntry={library.getEntry} onNavigate={navigate} onToggleFavorite={library.toggleFavorite}/>}
 {route.name==='anime'&&<CatalogPage mode="anime" initialGenre={route.genre} entries={library.entries} preferredGenres={library.profile.preferredGenres} getEntry={library.getEntry} onNavigate={navigate} onToggleFavorite={library.toggleFavorite}/>}
 {route.name==='manga'&&<CatalogPage mode="manga" initialGenre={route.genre} entries={library.entries} preferredGenres={library.profile.preferredGenres} getEntry={library.getEntry} onNavigate={navigate} onToggleFavorite={library.toggleFavorite}/>}
 {route.name==='title'&&<DetailPage mediaType={route.mediaType} id={route.id} timezone={library.profile.timezone} showJapaneseTitles={library.profile.showJapaneseTitles} customLists={library.customLists} getEntry={library.getEntry} onNavigate={navigate} onUpsertTitle={library.upsertTitle} onUpdateEntry={library.updateEntry} onStepProgress={library.stepProgress} onToggleFavorite={library.toggleFavorite} onRemoveEntry={library.removeEntry} onToggleList={library.toggleItemInList} cloudConnected={Boolean(cloudSync.user)}/>}
 {route.name==='watch'&&<WatchPage animeId={route.animeId} episodeId={route.episodeId} onNavigate={navigate} cloudUserId={cloudSync.user?.uid??null}/>}
 {route.name==='calendar'&&<CalendarPage entries={library.entries} timezone={library.profile.timezone} onNavigate={navigate}/>}
 {route.name==='library'&&<LibraryPage entries={library.entries} customLists={library.customLists} cloudSync={cloudSync} onNavigate={navigate} onUpdateEntry={library.updateEntry} onStepProgress={library.stepProgress} onRemoveEntry={library.removeEntry} onCreateList={library.createCustomList} onDeleteList={library.deleteCustomList} onToggleList={library.toggleItemInList} onImportEntries={library.importEntries}/>}
 {route.name==='rankings'&&<RankingsPage entries={library.entries} onNavigate={navigate}/>}
 {route.name==='profile'&&<ProfilePage profile={library.profile} entries={library.entries} customLists={library.customLists} stats={library.stats} cloudSync={cloudSync} onUpdateProfile={library.updateProfile} onNavigate={navigate}/>}
 </main><Footer onNavigate={navigate}/><MobileNav route={route} onNavigate={navigate} menuOpen={mobileMenuOpen} onCloseMenu={()=>setMobileMenuOpen(false)}/></div></AppErrorBoundary>;
}
