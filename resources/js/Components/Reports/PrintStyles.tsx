export default function PrintStyles() {
    return (
        <style>{`
            @media print {
                @page { margin: 12mm 15mm; size: A4; }
                body {
                    font-size: 9.5px !important;
                    color: #000 !important;
                    print-color-adjust: exact;
                    -webkit-print-color-adjust: exact;
                }
                * {
                    print-color-adjust: exact;
                    -webkit-print-color-adjust: exact;
                }
                .print-title { font-size: 18px !important; }
                .print-hero { font-size: 20px !important; }
                .print-section { font-size: 12px !important; }
                .print-table { font-size: 8.5px !important; }
                .print-table th, .print-table td { padding: 3px 6px !important; }
                .print-card { padding: 8px 12px !important; margin-bottom: 8px !important; }
                tr, .print-card { break-inside: avoid; }
                thead { display: table-header-group; }
            }
        `}</style>
    );
}
