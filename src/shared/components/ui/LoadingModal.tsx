import { useId } from 'react';
import { ProgressSpinner } from 'primereact/progressspinner';
import { Modal } from './Modal';
import styles from './LoadingModal.module.css';

interface LoadingModalProps {
    visible: boolean;
    onHide: () => void;
}

/** Stands in for a dialog while the record it shows is loading. */
export default function LoadingModal({ visible, onHide }: LoadingModalProps) {
    const titleId = useId();

    return (
        <Modal visible={visible} onHide={onHide} labelledBy={titleId} width={320} position="center">
            <div className={styles.body} aria-busy="true">
                <ProgressSpinner className={styles.spinner} />
                <span id={titleId}>Carregando…</span>
            </div>
        </Modal>
    );
}
