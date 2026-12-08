import React from 'react';
import { t } from '../i18n';

// Taran Samaj mark: an open granth resting on a vedi (altar stand), with a bindu above.
// In Taran Panth chaityalayas the altar holds scripture instead of an idol, so the
// book on the stand is the community's own symbol. The bindu stands for the Siddha
// ("ॐ नमः सिद्धम्").
const TaranMark = ({ className = 'h-5 w-5', bindu = '#e9a01b', title = t('taran.markLabel') }) => (
    <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={className}
        role="img"
        aria-label={title}
    >
        <circle cx="12" cy="3.6" r="1.35" fill={bindu} stroke="none" />
        <path d="M12 8.2C9.6 6.9 6.7 6.6 3.8 7.3v8.6c2.9-.7 5.8-.4 8.2.9" />
        <path d="M12 8.2c2.4-1.3 5.3-1.6 8.2-.9v8.6c-2.9-.7-5.8-.4-8.2.9" />
        <path d="M12 8.2v8.6" />
        <path d="M5.5 19.2h13" />
        <path d="M7.5 19.2 6.6 21.4M16.5 19.2l.9 2.2" />
    </svg>
);

export default TaranMark;
