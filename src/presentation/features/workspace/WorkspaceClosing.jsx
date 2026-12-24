import { MotionToggle } from "../../components/ui/MotionToggle.jsx";

export function WorkspaceClosing({ image, onOpenPortfolio, whatsappNumber }) {
  const number = String(whatsappNumber ?? "").replace(/\D/g, "");
  return (
    <footer className="workspace-closing" aria-label="Información legal">
      {image && <img className="workspace-closing-image" src={image} alt="" loading="lazy" />}
      <p className="workspace-closing-title">Cuéntame qué<br />quieres grabar</p>
      <div className="workspace-closing-links">
        {number && <a href={`https://wa.me/${number}`} target="_blank" rel="noopener noreferrer">WhatsApp</a>}
        {onOpenPortfolio && <button type="button" onClick={onOpenPortfolio}>Portafolio</button>}
      </div>
      <div className="workspace-closing-legal">
        <span>Chri5tyan</span>
        <span>Cuenca, Ecuador</span>
        <MotionToggle />
        <nav aria-label="Documentos legales">
          <a href="./terminos/" target="_blank" rel="noopener noreferrer" title="Abrir términos y condiciones en otra pestaña">Términos y condiciones</a>
          <a href="./privacidad/" target="_blank" rel="noopener noreferrer" title="Abrir privacidad en otra pestaña">Privacidad</a>
        </nav>
      </div>
    </footer>
  );
}
