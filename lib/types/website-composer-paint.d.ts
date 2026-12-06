export interface ComposerPaint {
    fill: string;
    radius: string;
    border: string;
    shadow: string;
}
/** Read only paint properties from the host skin's public composer hook. */
export declare function readHostComposerPaint(sample: HTMLElement): ComposerPaint & {
    filter: string;
};
/** Serialized into the guest. Style the verified composer shell and leave its controls intact. */
export declare function applyWebsiteComposerPaint(doc: Document, origin: string, paint: ComposerPaint | null): void;
/** Only accept a composer rectangle wholly inside the current guest viewport. */
export declare function parseComposerRect(message: string, width: number, height: number): [number, number, number, number] | null;
