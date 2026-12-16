import crypto from "crypto";
import * as cheerio from "cheerio";

export const cleanText = (value = "") => {
    if (!value) return "";

    const $ = cheerio.load(value);

    return $.text()
        .replace(/\u00a0/g, " ")
        .replace(/\r\n/g, "\n")
        .replace(/[ \t]+/g, " ")
        .replace(/\n\s*\n+/g, "\n\n")
        .trim();
};

export const cleanJobTitle = (value = "") => {
    return cleanText(value)
        .replace(/â¯/g, " ")
        .replace(/Â/g, "")
        .replace(/â/g, " - ")
        .replace(/Ã+/g, "")
        .replace(/\s+/g, " ")
        .trim();
};

export const normalizeUrl = (url = "") => {
    try {
        const parsedUrl = new URL(url);

        parsedUrl.hash = "";

        ["utm_source", "utm_medium", "utm_campaign", "fbclid"]
            .forEach(param => parsedUrl.searchParams.delete(param));

        return parsedUrl.toString();
    } catch {
        return "";
    }
};

export const extractCompanyName = (title = "") => {
    const match = cleanText(title).match(/\s+at\s+(.+)$/i);

    return match ? match[1].trim() : "";
};

export const generateContentHash = (job) => {
    const content = [
        job.jobTitle,
        job.companyName,
        job.location,
        job.jobDescription
    ].join("|").toLowerCase();

    return crypto
        .createHash("sha256")
        .update(content)
        .digest("hex");
};

export const normalizeMyJobMagJob = (item) => {
    const jobTitle = cleanJobTitle(
        item.position || item.title
    );

    const sourceUrl = item.link || "";

    const job = {
        jobTitle,
        companyName:
            extractCompanyName(item.title) ||
            cleanText(item.company) ||
            "Not specified",

        location: "Not specified",
        employmentType: "Not specified",

        jobDescription: cleanText(
            item.content || item.contentSnippet
        ),

        jobRequirements: "",

        applicationUrl: "",
        sourceUrl,

        normalizedUrl: normalizeUrl(sourceUrl),

        source: "MyJobMag",
        externalJobId: item.guid || sourceUrl,

        publishedAt: item.isoDate
            ? new Date(item.isoDate)
            : null,

        rawData: item,
        lastScrapedAt: new Date()
    };

    job.contentHash = generateContentHash(job);

    return job;
};