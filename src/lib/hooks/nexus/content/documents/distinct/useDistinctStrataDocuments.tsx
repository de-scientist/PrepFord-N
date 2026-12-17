'use client';

import { useEffect, useState } from "react";
import { devLog } from "@/lib/utils/devLog";
import { strataService } from "@/lib/services/nexus/strata/strataService";

export interface StrataItem {
  id: number;
  guid_id: string;

  // hierarchy
  exam_id: number;
  section_id: number;

  // file
  file_name: string;
  file_path: string;
  file_description: string;
  file_tag: string;
  file_size: number;

  // metadata
  target: string;
  type: string;
  status: string;
  segment: string;
  fragment: string;
  link: string;
  weight: number;

  // timestamps
  created_at: string;
  updated_at: string | null;
}

export const useDistinctStrataDocuments = (sectionId?: number) => {

  // Ã°Å¸â€˜â€¡ LOG IMMEDIATELY WHEN HOOK IS CALLED
  devLog(
    'Ã°Å¸Â§Â  [useDistinctStrataDocuments] Hook invoked with sectionId:',
    sectionId
  );

  const [documents, setDocuments] = useState<StrataItem[]>([]);
  const [filteredDocuments, setFilteredDocuments] = useState<StrataItem[]>([]);
  const [documentSearch, setDocumentSearch] = useState('');
  const FETCH_TYPE = 'DistinctFetch';

  // Fetch documents whenever sectionId changes
  useEffect(() => {
    const fetchDocuments = async () => {
      if (!sectionId) {
        setDocuments([]);
        setFilteredDocuments([]);
        return;
      }

      try {
        devLog(`Ã°Å¸Å¡â‚¬ [useDistinctStrataDocuments] Fetching Documents for Section ${sectionId}...`);

        devLog("Ã°Å¸Â§Âª [useDistinctStrataDocuments] About to call strataService with:");
        devLog("  resource:", "Document");
        devLog("  action (FETCH_TYPE):", FETCH_TYPE);
        devLog("  payload:", { section_id: sectionId });

        const result = await strataService<StrataItem[]>(
          "Document",       //  Resource is "Document"
          FETCH_TYPE,      //  Action type
          { section_id: sectionId } //  Payload
        );

        devLog("Ã°Å¸â€œÂ¥ [useDistinctStrataDocuments] Raw result:", result);
        devLog("Ã°Å¸â€œÂ¦ [useDistinctStrataDocuments] result.data:", result?.data);

        if (result?.error) {
          throw new Error(result.error);
        }

        const data = result?.data ?? [];
        setDocuments(data);
        setFilteredDocuments(data.slice(0, 20));

      } catch (err) {
        console.error("Ã¢ÂÅ’ [useDistinctStrataDocuments] Failed to fetch documents:", err);
        setDocuments([]);
        setFilteredDocuments([]);
      }
    };

    fetchDocuments();
  }, [sectionId]);

  // Filter documents when search changes
  useEffect(() => {
    const filtered = documents
      .filter(document =>
        document.file_name?.toLowerCase().includes(documentSearch.toLowerCase())
      )
      .slice(0, 20);

    setFilteredDocuments(filtered);
  }, [documentSearch, documents]);

  return {
    documents,
    filteredDocuments,
    documentSearch,
    setDocumentSearch,
  };
};
