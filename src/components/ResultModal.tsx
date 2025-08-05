import React from 'react';
import type { CapturedId, DateResult } from "@scandit/web-datacapture-id";

interface ResultModalProps {
  capturedId: CapturedId;
  onClose: () => void;
}

const ResultModal = ({ capturedId, onClose }: ResultModalProps) => {
  const getHeader = (): string => {
    if (capturedId.mrzResult) return "MRZ Result";
    if (capturedId.vizResult) return "VIZ Result";
    if (capturedId.barcode) return "Barcode Result";
    return "ID Capture Result";
  };

  const renderField = (label: string, value: unknown) => {
    if (value == null || value === "") return null;
    
    return (
      <div key={label}>
        <p className="label">{label}</p>
        <p>{String(value)}</p>
      </div>
    );
  };

  const formatDate = (dateResult: DateResult | null) => {
    if (!dateResult) return "";
    return `${dateResult.month}-${dateResult.day}-${dateResult.year}`;
  };

  const getFields = () => {
    const dateOfBirth = formatDate(capturedId.dateOfBirth);
    const fields: Array<[string, unknown]> = [
      ["First Name", capturedId.firstName],
      ["Last Name", capturedId.lastName],
      ["Full Name", capturedId.fullName],
      ["Date of Birth", dateOfBirth],
      ["Document Number", capturedId.documentNumber],
      ["Issuing Country", capturedId.issuingCountry.toLocaleUpperCase()],
    ];

    if (capturedId.mrzResult) {
      fields.push(["Document Code", capturedId.mrzResult.documentCode]);
    }

    return fields.filter(([, value]) => value != null && value !== "");
  };

  return (
    <div id="result" className="h-full">
      <div id="result-header">{getHeader()}</div>
      <div id="result-content">
        {capturedId.images.face && (
          <>
            <p className="label">Face</p>
            <img src={`data:image/png;base64,${capturedId.images.face}`} alt="Face" />
          </>
        )}
        {getFields().map(([label, value]) => renderField(label, value))}
      </div>
      <div id="result-footer">
        <button onClick={onClose}>Close</button>
      </div>
    </div>
  );
};

export default ResultModal; 