import * as cheerio from "cheerio";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const pdfParse = require("pdf-parse");

const BLOCKED_DOMAINS = [
    "myjobmag.co.ke",
    "myjobmag.com",
    "brightermonday.co.ke",
    "brightermonday.com",
    "fuzu.com",
    "fuzu.co.ke",
    "linkedin.com",
    "indeed.com",
    "glassdoor.com",
    "careerjet.com",
    "jobwebkenya.com",
    "unjobs.org",
    "jobsinkenya.co.ke"
];

const APPLICATION_PLATFORMS = [
    "docs.google.com",
    "forms.google.com",
    "forms.office.com",
    "forms.cloud.microsoft",
    "myworkdayjobs.com",
    "greenhouse.io",
    "lever.co",
    "ashbyhq.com",
    "smartrecruiters.com",
    "workable.com",
    "bamboohr.com",
    "recruitee.com",
    "icims.com",
    "oraclecloud.com",
    "zohorecruit.com",
    "taleo.net",
    "csod.com",
    "ultipro.com",
    "centyhq.com",
    "careers-page.com"
];

const TRACKING_PARAMETERS = [
    "utm_source",
    "utm_medium",
    "utm_campaign",
    "utm_term",
    "utm_content",
    "utm_id",
    "gclid",
    "fbclid"
];

const APPLICATION_PATH_PATTERN =
    /\/(apply|application|applications|career|careers|job|jobs|candidate|recruitment|recruiting)(\/|$|-)/i;

const APPLICATION_TEXT_PATTERN =
    /\b(apply|application|submit application|career portal|apply now|submit your cv|send your cv)\b/i;

const STOP_WORDS = new Set([
    "the", "and", "for", "with", "from", "into",
    "of", "in", "to", "a", "an", "at", "on",
    "by", "is", "are", "this", "that", "your",
    "our", "you", "we", "will", "who", "what",
    "assistant", "senior", "junior", "officer",
    "manager", "position", "vacancy", "vacancies",
    "job", "jobs", "career", "careers", "apply",
    "application", "limited", "ltd", "company",
    "group", "organization", "organisation"
]);

const PDF_GENERIC_TITLE_WORDS = new Set([
    "internship",
    "intern",
    "trainee",
    "graduate",
    "senior",
    "junior",
    "assistant",
    "officer",
    "manager",
    "executive",
    "coordinator",
    "director",
    "specialist",
    "technician",
    "consultant",
    "administrator",
    "supervisor",
    "position",
    "vacancy",
    "vacancies",
    "posts"
]);

const MAX_PDF_SIZE = 12 * 1024 * 1024;

const createResult = ({
    applicationUrl = "",
    verified = false,
    reason = "Destination could not be verified",
    destinationType = "unknown"
}) => ({
    applicationUrl,
    verified,
    reason,
    destinationType
});

const cleanApplicationUrl = (value) => {
    try {
        const url = new URL(value);

        TRACKING_PARAMETERS.forEach(parameter => {
            url.searchParams.delete(parameter);
        });

        return url.toString();
    } catch {
        return value;
    }
};

const parseHttpUrl = (value, baseUrl) => {
    try {
        const url = new URL(value, baseUrl);

        if (!["http:", "https:"].includes(url.protocol)) {
            return null;
        }

        return url;
    } catch {
        return null;
    }
};

const isBlockedDomain = (hostname) => {
    const domain = hostname.toLowerCase();

    return BLOCKED_DOMAINS.some(blocked =>
        domain === blocked || domain.endsWith(`.${blocked}`)
    );
};

const isAllowedDestination = (url) => {
    return url && !isBlockedDomain(url.hostname);
};

const isKnownApplicationPlatform = (hostname) => {
    const domain = hostname.toLowerCase();

    return APPLICATION_PLATFORMS.some(platform =>
        domain === platform || domain.endsWith(`.${platform}`)
    );
};

const isApplicationLink = (text, url) => {
    return (
        APPLICATION_TEXT_PATTERN.test(text) ||
        isKnownApplicationPlatform(url.hostname)
    );
};

const isApplicationPath = (url) => {
    return APPLICATION_PATH_PATTERN.test(url.pathname);
};

const isPdfUrl = (url, contentType = "") => {
    return (
        /\.pdf$/i.test(url.pathname) ||
        contentType.toLowerCase().includes("application/pdf")
    );
};

const isSameUrl = (first, second) => {
    try {
        const firstUrl = new URL(first);
        const secondUrl = new URL(second);

        firstUrl.hash = "";
        secondUrl.hash = "";

        return firstUrl.href === secondUrl.href;
    } catch {
        return false;
    }
};

const normalizeText = (value = "") => {
    return String(value)
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, " ")
        .trim();
};

const getMeaningfulWords = (value = "") => {
    return normalizeText(value)
        .split(/\s+/)
        .filter(word =>
            word.length > 2 && !STOP_WORDS.has(word)
        );
};

const getSpecificPdfTitleWords = (jobTitle) => {
    return getMeaningfulWords(jobTitle).filter(
        word => !PDF_GENERIC_TITLE_WORDS.has(word)
    );
};

const getPageText = (html) => {
    const $ = cheerio.load(html);

    const title = $("title").text();
    const description =
        $('meta[name="description"]').attr("content") || "";

    $("script, style, noscript, svg").remove();

    return normalizeText(
        `${title} ${description} ${$("body").text()}`
    );
};

const matchesJobTitle = (jobTitle, pageText, flexible = false) => {
    if (!jobTitle || !pageText) return null;

    const titleWords = getMeaningfulWords(jobTitle);
    const normalizedPage = normalizeText(pageText);

    if (!titleWords.length) return null;

    const matchedWords = titleWords.filter(word =>
        normalizedPage.includes(word)
    );

    const threshold = flexible
        ? Math.max(1, Math.ceil(titleWords.length * 0.35))
        : Math.max(1, Math.ceil(titleWords.length * 0.5));

    return matchedWords.length >= threshold;
};

const matchesCompany = (companyName, pageText) => {
    if (
        !companyName ||
        companyName.toLowerCase() === "not specified" ||
        !pageText
    ) {
        return null;
    }

    const companyWords = getMeaningfulWords(companyName);
    const normalizedPage = normalizeText(pageText);

    if (!companyWords.length) return null;

    const matchedWords = companyWords.filter(word =>
        normalizedPage.includes(word)
    );

    return matchedWords.length >= Math.max(
        1,
        Math.ceil(companyWords.length * 0.5)
    );
};

const matchesPdfCompany = (companyName, pdfText) => {
    if (
        !companyName ||
        companyName.toLowerCase() === "not specified"
    ) {
        return null;
    }

    const companyWords = getMeaningfulWords(companyName);

    if (!companyWords.length) return null;

    const matchedWords = companyWords.filter(word =>
        pdfText.includes(word)
    );

    if (companyWords.length === 1) {
        return matchedWords.length === 1;
    }

    return (
        matchedWords.length >= 2 &&
        matchedWords.length >= Math.ceil(companyWords.length * 0.75)
    );
};

const verifyJobContext = ({
    jobTitle,
    companyName,
    pageText
}) => {
    if (!pageText) {
        return {
            verified: false,
            reason: "Destination does not contain readable job information"
        };
    }

    const titleMatch = matchesJobTitle(jobTitle, pageText);
    const companyMatch = matchesCompany(companyName, pageText);

    if (titleMatch === true) {
        return {
            verified: true,
            reason: ""
        };
    }

    if (titleMatch === false) {
        return {
            verified: false,
            reason: "Destination page does not match the job title"
        };
    }

    if (companyMatch === true) {
        return {
            verified: true,
            reason: ""
        };
    }

    return {
        verified: false,
        reason: "Could not establish that the destination belongs to this job"
    };
};

const fetchPage = async (url) => {
    return fetch(url, {
        headers: {
            "User-Agent": "Mozilla/5.0 (compatible; SkillBridgeBot/1.0)",
            "Accept": "text/html,application/xhtml+xml,application/pdf,*/*"
        },
        redirect: "follow",
        signal: AbortSignal.timeout(15000)
    });
};

// Verify PDF contents against the specific vacancy and employer.
const verifyPdfDestination = async ({
    finalUrl,
    response,
    jobTitle,
    companyName
}) => {
    try {
        const contentLength = Number(
            response.headers.get("content-length") || 0
        );

        if (contentLength > MAX_PDF_SIZE) {
            return createResult({
                reason: "PDF exceeds the allowed verification size"
            });
        }

        const arrayBuffer = await response.arrayBuffer();

        if (arrayBuffer.byteLength > MAX_PDF_SIZE) {
            return createResult({
                reason: "PDF exceeds the allowed verification size"
            });
        }

        const buffer = Buffer.from(arrayBuffer);

        if (
            buffer.length < 5 ||
            buffer.subarray(0, 5).toString() !== "%PDF-"
        ) {
            return createResult({
                reason: "Downloaded application document is not a valid PDF"
            });
        }

        const pdfData = await pdfParse(buffer);
        const pdfText = normalizeText(pdfData.text || "");

        if (!pdfText || pdfText.length < 20) {
            return createResult({
                reason: "PDF contains insufficient readable text for verification"
            });
        }

        if (!jobTitle) {
            return createResult({
                reason: "Job title is unavailable for PDF verification"
            });
        }

        const normalizedTitle = normalizeText(jobTitle);
        const specificWords = getSpecificPdfTitleWords(jobTitle);

        const companyMatch = matchesPdfCompany(
            companyName,
            pdfText
        );

        if (companyMatch === false) {
            console.log("PDF employer mismatch:", {
                jobTitle,
                companyName,
                url: finalUrl.href,
                start: pdfText.slice(0, 300)
            });

            return createResult({
                reason: "PDF does not identify the expected employer"
            });
        }

        let titleVerified = pdfText.includes(normalizedTitle);

        if (!titleVerified && specificWords.length >= 2) {
            const matchedWords = specificWords.filter(word =>
                pdfText.includes(word)
            );

            const requiredMatches = Math.max(
                2,
                Math.ceil(specificWords.length * 0.75)
            );

            titleVerified = matchedWords.length >= requiredMatches;
        }

        if (
            !titleVerified &&
            specificWords.length === 1 &&
            companyMatch === true
        ) {
            titleVerified = pdfText.includes(specificWords[0]);
        }

        if (!titleVerified) {
            return createResult({
                reason: specificWords.length === 0
                    ? "Job title is too generic to verify against this PDF"
                    : "PDF does not sufficiently identify this specific vacancy"
            });
        }

        if (
            companyName &&
            companyName.toLowerCase() !== "not specified" &&
            companyMatch !== true
        ) {
            return createResult({
                reason: "PDF employer confirmation is missing or insufficient"
            });
        }

        return createResult({
            applicationUrl: cleanApplicationUrl(finalUrl.toString()),
            verified: true,
            reason: "PDF contents match the specific vacancy and employer",
            destinationType: "application_form"
        });

    } catch (error) {
        console.error("PDF verification error:", error.message);

        return createResult({
            reason: "Could not extract or verify PDF contents"
        });
    }
};

// Verify the final external application destination.
const verifyCandidate = async ({
    candidateUrl,
    jobTitle,
    companyName
}) => {
    try {
        const response = await fetchPage(candidateUrl);

        const finalUrl = parseHttpUrl(
            response.url || candidateUrl
        );

        if (!finalUrl || !isAllowedDestination(finalUrl)) {
            return {
                verified: false,
                reason: "Candidate redirected to a blocked destination"
            };
        }

        if (!response.ok) {
            return {
                verified: false,
                reason: `Application destination returned HTTP ${response.status}`
            };
        }

        const contentType = response.headers.get("content-type") || "";

        if (isPdfUrl(finalUrl, contentType)) {
            return await verifyPdfDestination({
                finalUrl,
                response,
                jobTitle,
                companyName
            });
        }

        if (!contentType.toLowerCase().includes("text/html")) {
            return {
                verified: false,
                reason: "Could not verify the job details on the application page"
            };
        }

        const html = await response.text();
        const pageText = getPageText(html);

        const context = verifyJobContext({
            jobTitle,
            companyName,
            pageText
        });

        if (!context.verified) {
            return context;
        }

        return {
            verified: true,
            applicationUrl: cleanApplicationUrl(finalUrl.toString()),
            destinationType: "online_application",
            reason: isKnownApplicationPlatform(finalUrl.hostname)
                ? "Recruitment platform and job details verified"
                : "Employer application destination verified"
        };

    } catch (error) {
        return {
            verified: false,
            reason: error.name === "TimeoutError"
                ? "Application destination verification timed out"
                : "Could not access the application destination"
        };
    }
};

// Resolve the actual employer application destination.
export const resolveApplicationDestination = async ({
    applicationPageUrl,
    sourceUrl,
    jobTitle,
    companyName
}) => {
    if (!applicationPageUrl) {
        return createResult({
            reason: "No application page was provided"
        });
    }

    const applicationPage = parseHttpUrl(applicationPageUrl);

    if (!applicationPage) {
        return createResult({
            reason: "Invalid application page URL"
        });
    }

    try {
        const response = await fetchPage(applicationPage.toString());

        const finalUrl = parseHttpUrl(
            response.url || applicationPage.toString()
        );

        if (!finalUrl) {
            return createResult({
                reason: "Invalid final destination URL"
            });
        }

        // Never accept a competing job board as the final destination.
        if (
            isBlockedDomain(finalUrl.hostname) &&
            finalUrl.hostname !== applicationPage.hostname
        ) {
            return createResult({
                reason: "Final destination belongs to a blocked job board"
            });
        }

        if (!response.ok) {
            return createResult({
                reason: `HTTP ${response.status}; destination could not be verified`
            });
        }

        const contentType = response.headers.get("content-type") || "";

        if (isPdfUrl(finalUrl, contentType)) {
            return await verifyPdfDestination({
                finalUrl,
                response,
                jobTitle,
                companyName
            });
        }

        if (!contentType.toLowerCase().includes("text/html")) {
            return createResult({
                reason: "Application page does not contain readable application instructions"
            });
        }

        const html = await response.text();

        const redirected = !isSameUrl(
            finalUrl.toString(),
            applicationPage.toString()
        );

        let redirectFailure = "";

        // Accept a redirect landing page if it matches the job.
        // Otherwise, keep going and look for an apply link on it.
        if (redirected && isAllowedDestination(finalUrl)) {
            const pageText = getPageText(html);

            const context = verifyJobContext({
                jobTitle,
                companyName,
                pageText
            });

            if (context.verified) {
                return createResult({
                    applicationUrl: cleanApplicationUrl(finalUrl.toString()),
                    verified: true,
                    destinationType: "online_application",
                    reason: isKnownApplicationPlatform(finalUrl.hostname)
                        ? "Recruitment platform and job details verified"
                        : "Employer application destination verified"
                });
            }

            redirectFailure = context.reason;

            console.log("Redirect not verified:", {
                jobTitle,
                url: finalUrl.href,
                textLength: pageText.length
            });
        }

        const $ = cheerio.load(html);
        const candidates = [];

        $("a[href]").each((index, element) => {
            const href = $(element).attr("href");
            const text = $(element).text().trim();

            if (!href) return;

            const parsedUrl = parseHttpUrl(
                href,
                finalUrl.toString()
            );

            if (!isAllowedDestination(parsedUrl)) return;

            if (
                sourceUrl &&
                isSameUrl(parsedUrl.toString(), sourceUrl)
            ) {
                return;
            }

            // Skip links that point back to the page we are already on.
            if (isSameUrl(parsedUrl.toString(), finalUrl.toString())) {
                return;
            }

            if (
                !isApplicationLink(text, parsedUrl) &&
                !isApplicationPath(parsedUrl)
            ) {
                return;
            }

            candidates.push({
                url: cleanApplicationUrl(parsedUrl.toString()),
                knownPlatform: isKnownApplicationPlatform(parsedUrl.hostname),
                labelled: APPLICATION_TEXT_PATTERN.test(text),
                applicationPath: isApplicationPath(parsedUrl)
            });
        });

        const uniqueCandidates = [
            ...new Map(
                candidates.map(candidate => [
                    candidate.url,
                    candidate
                ])
            ).values()
        ];

        const platformCandidates = uniqueCandidates.filter(
            candidate => candidate.knownPlatform
        );

        const possibleCandidates = platformCandidates.length
            ? platformCandidates
            : uniqueCandidates;

        if (possibleCandidates.length === 0) {
            return createResult({
                reason: redirectFailure ||
                    "No identifiable application destination found"
            });
        }

        if (possibleCandidates.length > 1) {
            return createResult({
                reason: "Multiple possible application destinations found"
            });
        }

        const candidate = await verifyCandidate({
            candidateUrl: possibleCandidates[0].url,
            jobTitle,
            companyName
        });

        if (!candidate.verified) {
            return createResult({
                reason: candidate.reason
            });
        }

        return createResult(candidate);

    } catch (error) {
        console.error(
            "Application destination resolver error:",
            error.message
        );

        return createResult({
            reason: error.name === "TimeoutError"
                ? "Application page request timed out"
                : "Could not access the application page"
        });
    }
};