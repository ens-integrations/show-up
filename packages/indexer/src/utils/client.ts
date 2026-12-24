import { Chain, createPublicClient, http } from "viem";
import { normalize } from "viem/ens";
import { baseSepolia, sepolia, optimism, mainnet, base } from "viem/chains";
import { TruncateMiddle } from "./mapping";

const ENS_TEXT_KEYS = [
  "description",
  "url",
  "avatar",
  "email",
  "com.twitter",
  "com.github",
  "com.discord",
  "com.telegram",
];

export function GetClient(chainId: number) {
  let chain: Chain = optimism;
  if (chainId == 10) chain = optimism;
  if (chainId == 8453) chain = base;
  if (chainId == 11155111) chain = sepolia;
  if (chainId == 84532) chain = baseSepolia;

  return createPublicClient({
    chain: chain,
    transport: http(),
  });
}

export async function GetEnsProfile(address: string) {
  const client = createPublicClient({
    chain: mainnet,
    // batch the record reads below into one request, to stay within the RPC rate limit
    transport: http("https://cloudflare-eth.com", { batch: true }),
  });

  let name = TruncateMiddle(address);
  try {
    // console.log("Get ENS Name", address);
    const ensName = await client.getEnsName({
      address: address as any,
    });

    if (ensName) {
      name = ensName;
      // console.log("Get records for", name);
      const normalizedName = normalize(name);
      const [ensAvatar, ...records] = await Promise.all([
        client.getEnsAvatar({ name: normalizedName }),
        ...ENS_TEXT_KEYS.map((key) =>
          client.getEnsText({ name: normalizedName, key })
        ),
      ]);

      // Parse records
      const [
        description,
        url,
        avatar,
        email,
        twitterValue,
        githubValue,
        discord,
        telegramValue,
      ] = records;
      const twitter = twitterValue?.replace("https://twitter.com/", "") ?? null;
      const github = githubValue?.replace("https://github.com/", "") ?? null;
      const telegram = telegramValue?.replace("https://t.me/", "") ?? null;

      // Parse records
      return {
        id: address,
        name: name,
        avatar: ensAvatar ?? avatar,
        description: description,
        website: url,
        email: email,
        twitter: twitter,
        github: github,
        discord: discord,
        telegram: telegram,
      };
    }
  } catch (e) {
    // ignore
    console.log("Error fetching ENS Records", e);
  }

  return {
    id: address,
    name: name,
    avatar: null,
    description: null,
    website: null,
    email: null,
    twitter: null,
    github: null,
    discord: null,
    telegram: null,
  };
}
