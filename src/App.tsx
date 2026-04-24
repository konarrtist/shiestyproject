import { useState, useEffect } from "react";
import Header from "./components/Header";
import DashboardPage from "./components/DashboardPage";
import RaidsPage from "./components/RaidsPage";
import ItemsPage from "./components/ItemsPage";
import StorePage from "./components/StorePage";
import ReputationPage from "./components/ReputationPage";
import TrialsLeaderboardPage from "./components/TrialsLeaderboardPage";
import MemberListPage from "./components/MemberListPage";
import CodexPage from "./components/CodexPage";
import SettingsPage from "./components/SettingsPage";
import EventsPage from "./components/EventsPage";
import IntroPage from "./components/IntroPage";
import MarketplaceTradingHub from "./components/MarketplaceTradingHub";
import { RaiderBackdrop } from "./components/RaiderBackdrop";
import { PlayerProvider } from "./context/PlayerContext";
import "./intro.css";

export default function App() {
  const [activeTab, setActiveTab] = useState("dashboard");
  const [showIntro, setShowIntro] = useState(true);

  // Check if intro was already shown in this session
  useEffect(() => {
    const introShown = sessionStorage.getItem("intro_complete");
    if (introShown) {
      setShowIntro(false);
    }
  }, []);

  const handleIntroComplete = () => {
    setShowIntro(false);
    sessionStorage.setItem("intro_complete", "true");
  };

  const renderPage = () => {
    switch (activeTab) {
      case "dashboard":
        return <DashboardPage setActiveTab={setActiveTab} />;
      case "raids":
        return <RaidsPage />;
      case "stash":
        return <ItemsPage />;
      case "store":
        return <StorePage />;
      case "reputation":
        return <ReputationPage />;
      case "trials":
        return <TrialsLeaderboardPage />;
      case "members":
        return <MemberListPage />;
      case "codex":
        return <CodexPage />;
      case "events":
        return <EventsPage />;
      case "settings":
        return <SettingsPage />;
      case "tradinghub":
        return <MarketplaceTradingHub />;
      default:
        return <DashboardPage setActiveTab={setActiveTab} />;
    }
  };

  return (
    <PlayerProvider>
      <div className="min-h-screen bg-gradient-to-br from-black via-[#050505] to-[#111]">
        <RaiderBackdrop />
        {showIntro ? (
          <IntroPage onComplete={handleIntroComplete} />
        ) : (
          <>
            <Header activeTab={activeTab} setActiveTab={setActiveTab} />
            <main className="pb-20">{renderPage()}</main>
          </>
        )}
      </div>
    </PlayerProvider>
  );
}
