'use client';

import { useEffect, useState } from "react";
import { devLog } from "@/lib/utils/devLog";
import { strataService } from "@/lib/services/nexus/strata/strataService";

export interface StrataItem {
  id: number;
  name: string;
}

export const useAbsoluteStrataDocuments = () => {
  const [documents, setDocuments] = useState<StrataItem[]>([]);
  const [filteredDocuments, setFilteredDocuments] = useState<StrataItem[]>([]);
  const [documentSearch, setDocumentSearch] = useState('');
  const FETCH_TYPE = 'AbsoluteFetch';

  // Fetch documents from backend
  useEffect(() => {
    const fetchDocuments = async () => {
      try {
        devLog("Ã°Å¸Å¡â‚¬ [useAbsoluteStrataDocuments] Fetching Documents . . . ");

        const result = await strataService<StrataItem[]>("Course", FETCH_TYPE);

        devLog("Ã°Å¸â€œÂ¥ [useAbsoluteStrataDocuments] Raw result:", result);
        devLog("Ã°Å¸â€œÂ¦ [useAbsoluteStrataDocuments] result.data:", result?.data);
        devLog(
          "Ã°Å¸â€Â¢ [useAbsoluteStrataDocuments] Count:",
          Array.isArray(result?.data) ? result.data.length : "Not an array"
        );

        if (Array.isArray(result?.data)) {
          devLog(
            "Ã°Å¸Â§Âª [useAbsoluteStrataDocuments] First 3 items:",
            result.data.slice(0, 3)
          );
        }

        if (result?.error) {
          throw new Error(result.error);
        }

        const data = result?.data ?? [];

        setDocuments(data);
        setFilteredDocuments(data.slice(0, 20));

      } catch (err) {
        console.error("Ã¢ÂÅ’ [useAbsoluteStrataDocuments] Failed to fetch documents:", err);
        setDocuments([]);
        setFilteredDocuments([]);
      }
    };

    fetchDocuments();
  }, []);

  // Filter documents when search changes
  useEffect(() => {
    const filtered = documents
      .filter(course =>
        course.name?.toLowerCase().includes(documentSearch.toLowerCase())
      )
      .slice(0, 20);

    devLog(
      `Ã°Å¸â€Â [useAbsoluteStrataDocuments] Filtered ${filtered.length} documents for search: "${documentSearch}"`
    );

    setFilteredDocuments(filtered);
  }, [documentSearch, documents]);

  return {
    documents,
    filteredDocuments,
    documentSearch,
    setDocumentSearch,
  };
};
