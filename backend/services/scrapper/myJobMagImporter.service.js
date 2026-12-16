
import Parser from "rss-parser";
import * as cheerio from "cheerio";
import ScrapedJob from "../../models/ScrapedJob.js";

import {
    normalizeMyJobMagJob,
    generateContentHash
} from "./jobNormalizer.service.js";

import {
    resolveApplicationDestination
} from "./applicationDestinationResolver.service.js";

const parser = new Parser({
    timeout: 15000,
    headers: {
        "User-Agent": "SkillBridge Job Aggregator/1.0"
    },
    customFields: {
        item: ["position", "company", "industry"]
    }
});

const employmentTypeLabels = {
    FULL_TIME: "Full-time",
    PART_TIME: "Part-time",
    CONTRACT: "Contract",
    CONTRACTOR: "Contract",
    TEMPORARY: "Temporary",
    INTERN: "Internship",
    VOLUNTEER: "Volunteer",
    OTHER: "Other"
};

const isMyJobMagUrl = (url) => {
    try {
        const hostname = new URL(url).hostname.toLowerCase();

        return hostname === "myjobmag.co.ke" ||
            hostname.endsWith(".myjobmag.co.ke") ||
            hostname === "myjobmag.com" ||
            hostname.endsWith(".myjobmag.com");
    } catch {
        return true;
    }
};

const isValidExternalUrl = (url) => {
    try {
        const parsedUrl = new URL(url);

        return (
            ["http:", "https:"].includes(parsedUrl.protocol) &&
            !isMyJobMagUrl(url)
        );
    } catch {
        return false;
    }
};

// Extract a readable location.
const extractLocation = (jobLocation) => {
    if (!jobLocation) return "Not specified";

    const locations = Array.isArray(jobLocation)
        ? jobLocation
        : [jobLocation];

    const extractedLocations = locations.map(place => {
        const address = place.address;

        if (!address || typeof address !== "object") return "";

        const locality = address.addressLocality || "";
        const region = address.addressRegion || "";
        let country = address.addressCountry || "";

        if (typeof country === "object") {
            country = country.name || country.identifier || "";
        }

        const countryNames = {
            KE: "Kenya",
            TZ: "Tanzania",
            UG: "Uganda",
            RW: "Rwanda",
            US: "United States",
            GB: "United Kingdom"
        };

        country = countryNames[country.toUpperCase()] || country;

        const parts = [locality];

        if (region && region.toLowerCase() !== locality.toLowerCase()) {
            parts.push(region);
        }

        if (country) parts.push(country);

        return parts.filter(Boolean).join(", ");
    }).filter(Boolean);

    return [...new Set(extractedLocations)].join(" / ") || "Not specified";
};

// Convert employment types into readable labels.
const extractEmploymentType = (employmentType) => {
    if (!employmentType) return "Not specified";

    const types = Array.isArray(employmentType)
        ? employmentType
        : [employmentType];

    const labels = types.map(type => {
        const normalizedType = String(type)
            .split("/")
            .pop()
            .replace(/-/g, "_")
            .toUpperCase();

        return employmentTypeLabels[normalizedType] || type;
    });

    return [...new Set(labels)].join(", ");
};

// Find JobPosting data inside JSON-LD.
const findJobPosting = (item) => {
    if (!item) return null;

    if (Array.isArray(item)) {
        for (const entry of item) {
            const found = findJobPosting(entry);

            if (found) return found;
        }
    }

    if (typeof item === "object") {
        const type = item["@type"];

        if (
            type === "JobPosting" ||
            (Array.isArray(type) && type.includes("JobPosting"))
        ) {
            return item;
        }

        if (item["@graph"]) {
            return findJobPosting(item["@graph"]);
        }
    }

    return null;
};

// Find the application page or an explicitly labelled external apply link.
const findApplicationPage = ($, baseUrl) => {
    let applicationPageUrl = "";

    $("a[href]").each((index, element) => {
        const href = $(element).attr("href");

        if (!href) return;

        try {
            const absoluteUrl = new URL(href, baseUrl).toString();

            if (/\/apply-now\//i.test(absoluteUrl)) {
                applicationPageUrl = absoluteUrl;
                return false;
            }
        } catch {
            // Ignore invalid URLs.
        }
    });

    // Look for an explicitly labelled external application link.
    if (!applicationPageUrl) {
        $("a[href]").each((index, element) => {
            const href = $(element).attr("href");
            const linkText = $(element).text().trim();

            if (
                !href ||
                !/\b(apply|apply now|application|submit application)\b/i.test(linkText)
            ) {
                return;
            }

            try {
                const absoluteUrl = new URL(href, baseUrl).toString();

                if (isValidExternalUrl(absoluteUrl)) {
                    applicationPageUrl = absoluteUrl;
                    return false;
                }
            } catch {
                // Ignore invalid URLs.
            }
        });
    }

    return applicationPageUrl;
};

// Fetch structured job information and resolve its application destination.
const fetchMyJobMagDetails = async (
    jobUrl,
    jobTitle,
    companyName
) => {
    const maxAttempts = 3;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
        try {
            const response = await fetch(jobUrl, {
                headers: {
                    "User-Agent": "Mozilla/5.0"
                },
                signal: AbortSignal.timeout(15000)
            });

            if (!response.ok) {
                throw new Error(
                    `Job page returned status ${response.status}`
                );
            }

            const html = await response.text();
            const $ = cheerio.load(html);

            let jobPosting = null;

            $('script[type="application/ld+json"]').each((index, element) => {
                try {
                    const data = JSON.parse($(element).html());

                    jobPosting = findJobPosting(data);

                    if (jobPosting) return false;

                } catch (error) {
                    console.log(
                        "JSON-LD parsing error:",
                        error.message
                    );
                }
            });

            const applicationPageUrl = findApplicationPage($, jobUrl);

            let destination = {
                applicationUrl: "",
                verified: false,
                reason: "No application page found",
                destinationType: "unknown"
            };

            if (applicationPageUrl) {
                destination = await resolveApplicationDestination({
                    applicationPageUrl,
                    sourceUrl: jobUrl,
                    jobTitle,
                    companyName
                });
            }

            return {
                location: jobPosting
                    ? extractLocation(jobPosting.jobLocation)
                    : "Not specified",

                employmentType: jobPosting
                    ? extractEmploymentType(jobPosting.employmentType)
                    : "Not specified",

                applicationUrl: destination.verified
                    ? destination.applicationUrl
                    : "",

                applicationReason: destination.reason,

                applicationDestinationType: destination.verified
                    ? destination.destinationType
                    : "unknown"
            };

        } catch (error) {
            console.log(
                `Attempt ${attempt}/${maxAttempts} failed for ${jobUrl}: ${error.message}`
            );

            if (attempt < maxAttempts) {
                await new Promise(resolve => setTimeout(resolve, 1000));
            }
        }
    }

    console.log(`All attempts failed for ${jobUrl}`);

    return {
        location: "Not specified",
        employmentType: "Not specified",
        applicationUrl: "",
        applicationReason: "Unable to retrieve job details",
        applicationDestinationType: "unknown"
    };
};

const importMyJobMagJobs = async (feedUrl) => {
    const result = {
        success: false,
        source: "MyJobMag",
        totalFound: 0,
        imported: 0,
        updated: 0,
        skipped: 0,
        errors: []
    };

    try {
        if (!feedUrl) {
            throw new Error("MyJobMag RSS feed URL is required");
        }

        console.log("Fetching MyJobMag RSS feed...");

        const feed = await parser.parseURL(feedUrl);
        const items = feed.items || [];

        result.totalFound = items.length;

        console.log(`Found ${items.length} jobs. Starting import...\n`);

        const batchSize = 5;

        for (let i = 0; i < items.length; i += batchSize) {
            const batch = items.slice(i, i + batchSize);

            console.log(
                `Processing batch ${Math.floor(i / batchSize) + 1}...`
            );

            const batchResults = await Promise.all(
                batch.map(async (item, index) => {
                    try {
                        const jobNumber = i + index + 1;

                        console.log(
                            `[${jobNumber}/${items.length}] Processing: ${item.position || item.title}`
                        );

                        const job = normalizeMyJobMagJob(item);

                        if (
                            !job.jobTitle ||
                            !job.jobDescription ||
                            !job.sourceUrl ||
                            !job.normalizedUrl
                        ) {
                            return { status: "skipped" };
                        }

                        const details = await fetchMyJobMagDetails(
                            item.link,
                            job.jobTitle,
                            job.companyName
                        );

                        job.location = details.location;
                        job.employmentType = details.employmentType;
                        job.applicationUrl = details.applicationUrl;
                        job.applicationReason = details.applicationReason;
                        job.applicationDestinationType = details.applicationDestinationType;

                        job.contentHash = generateContentHash(job);

                        console.log(
                            `   Location: ${job.location} | Employment: ${job.employmentType}`
                        );

                        console.log(
                            `   Application URL: ${job.applicationUrl || "Not available"}`
                        );

                        console.log(
                            `   Destination check: ${job.applicationReason}`
                        );

                        const existingJob = await ScrapedJob.findOne({
                            source: "MyJobMag",
                            $or: [
                                { externalJobId: job.externalJobId },
                                { normalizedUrl: job.normalizedUrl }
                            ]
                        });

                        if (existingJob) {
                            existingJob.jobTitle = job.jobTitle;
                            existingJob.companyName = job.companyName;
                            existingJob.location = job.location;
                            existingJob.employmentType = job.employmentType;
                            existingJob.jobDescription = job.jobDescription;
                            existingJob.sourceUrl = job.sourceUrl;
                            existingJob.applicationUrl = job.applicationUrl;
                            existingJob.applicationReason = job.applicationReason;
                            existingJob.applicationDestinationType = job.applicationDestinationType;
                            existingJob.normalizedUrl = job.normalizedUrl;
                            existingJob.publishedAt = job.publishedAt;
                            existingJob.rawData = job.rawData;
                            existingJob.contentHash = job.contentHash;
                            existingJob.lastScrapedAt = new Date();

                            await existingJob.save();

                            return { status: "updated" };

                        } else {
                            await ScrapedJob.create({
                                ...job,
                                status: "pending_review"
                            });

                            return { status: "imported" };
                        }

                    } catch (error) {
                        console.log(
                            `Job processing error: ${error.message}`
                        );

                        return {
                            status: "error",
                            jobTitle: item.title || "Unknown job",
                            message: error.message
                        };
                    }
                })
            );

            for (const batchResult of batchResults) {
                if (batchResult.status === "imported") {
                    result.imported++;
                } else if (batchResult.status === "updated") {
                    result.updated++;
                } else if (batchResult.status === "skipped") {
                    result.skipped++;
                } else if (batchResult.status === "error") {
                    result.errors.push({
                        jobTitle: batchResult.jobTitle,
                        message: batchResult.message
                    });
                }
            }
        }

        result.success = true;

        console.log("\nMyJobMag import completed.");

        return result;

    } catch (error) {
        result.errors.push({
            message: error.message
        });

        return result;
    }
};

export default importMyJobMagJobs;
