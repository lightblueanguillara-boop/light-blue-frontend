// Testi scritti da fonti controllate (italia.it, Wikipedia, Turismo Roma). Orari e prezzi non ci sono apposta: cambiano.
import GuideLayout, { Block } from "../components/site/GuideLayout";

export default function WhatToSee() {
    return (
        <GuideLayout overline="Guida ai dintorni" title="Cosa vedere ad Anguillara Sabazia e sul Lago di Bracciano"
            other={["/come-arrivare", "Come arrivare da Roma"]}
            intro="Anguillara Sabazia è un borgo su un promontorio che entra nel Lago di Bracciano, in provincia di Roma. Il centro storico si visita a piedi; gli altri paesi del lago sono buone mete per una mezza giornata.">
            <Block title="Il borgo di Anguillara">
                <p>Si entra nel centro storico dalla Porta Maggiore, in piazza del Comune. Subito a destra c'è il <strong>Palazzo Baronale Orsini</strong>, oggi sede del municipio.</p>
                <p>La strada principale sale fino alla <strong>Collegiata di Santa Maria Assunta</strong>, nel punto più alto del promontorio, affacciata sul lago.</p>
                <p>Il Torrione ospita il <strong>Museo della civiltà contadina «A. Montori»</strong>. Vale la sosta anche la chiesa di San Biagio, patrono del paese, che si festeggia il 3 febbraio.</p>
            </Block>
            <Block title="Il Lago di Bracciano">
                <p>È un lago di origine vulcanica: 56,5 km² di superficie e circa 160 metri di profondità massima. Sulle sue rive ci sono tre comuni: Anguillara Sabazia, Bracciano e Trevignano Romano.</p>
                <p>La navigazione a motore è vietata ai privati, con poche eccezioni, perciò il lago è adatto a chi cerca il bagno, la canoa o la vela. Dal 1999 fa parte del Parco naturale regionale di Bracciano-Martignano.</p>
            </Block>
            <Block title="Bracciano e il castello Orsini-Odescalchi">
                <p>Il castello domina il paese di Bracciano. Lo fece costruire Napoleone Orsini dopo il 1470 ed è visitabile. Prima di andare conviene controllare i giorni di apertura sul sito del castello.</p>
            </Block>
            <Block title="Trevignano Romano">
                <p>Sta sulla sponda nord del lago, sotto i resti della Rocca. Da vedere la chiesa di Santa Maria Assunta, con il grande affresco dell'abside terminato nel 1517.</p>
            </Block>
            <Block title="Museo storico dell'Aeronautica Militare, a Vigna di Valle">
                <p>Sulla riva del lago, nel comune di Bracciano, raccoglie oltre 80 velivoli in grandi hangar. È una buona idea con i bambini o se piove. Giorni e orari sono sul sito dell'Aeronautica Militare.</p>
            </Block>
            <Block title="Il lago di Martignano">
                <p>È un piccolo lago vulcanico a circa 2 km da quello di Bracciano, senza paesi sulle rive: il posto giusto per camminare o andare in canoa. Dal lato di Anguillara c'è un parcheggio pubblico con navetta per la riva; prima di partire conviene verificare che sia attiva.</p>
            </Block>
        </GuideLayout>
    );
}
