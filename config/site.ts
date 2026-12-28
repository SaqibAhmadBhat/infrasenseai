import { companyData } from "@/content/company";

export const siteConfig = {
  name: companyData.name,
  description: companyData.description,
  url: companyData.contact.website,
  ogImage: "https://infrasenseai.online/brand/social/og-image.png",
  links: {
    linkedin: companyData.contact.linkedin,
    github: "https://github.com/SaqibAhmadBhat/infrasenseai",
  },
};
