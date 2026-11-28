import NavBas from "@/components/NavBas";
import FabriqueZistoir from "@/components/FabriqueZistoir";
export const metadata = { title: "Fabrique à zistoir · Kwélafé" };
export default function Page() {
  return (<><main className="page page-creole-enfant">
    <header className="ce-entete bd-zistoir">
      <div style={{ fontSize: 60 }}>📖</div>
      <div><div className="eyebrow">Coin des enfants</div><h1>Fabrique à zistoir</h1><p>Choisis ton héros, ton lieu, ton compagnon et ton objet : ton histoire péi est prête !</p></div>
    </header>
    <FabriqueZistoir />
  </main><NavBas /></>);
}
