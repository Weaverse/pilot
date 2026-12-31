import {
  createSchema,
  type WeaverseComponentProps,
  useParentInstance,
  type WeaverseImage,
} from "@weaverse/hydrogen/react-router";
import { Link } from "react-router";
import { Icon } from "~/components/icon";
import { Image } from "~/components/image";
import { useWeaverseStudioCheck } from "~/hooks/use-weaverse-studio-check";
import { elementAttributes } from "~/utils/element-attributes";
import { imageOrPlaceholder } from "~/utils/placeholder";
import type { OurTeamQuery } from ".";

type MemberType = {
  name: string;
  title: string;
  bio: string;
  avatar: WeaverseImage;
  github_url: string;
  linkedin_url: string;
  x_url: string;
};

interface TeamMembersProps extends WeaverseComponentProps {}

function TeamMembers(props: TeamMembersProps) {
  const { ...rest } = props;
  const parent = useParentInstance();
  const isDesignMode = useWeaverseStudioCheck();
  const isSelected = Boolean(parent.data?.metaobject);
  const { metaobjects }: OurTeamQuery = parent.data?.loaderData || {};
  if (metaobjects?.nodes?.length) {
    const members = metaobjects.nodes;
    return (
      <div
        {...elementAttributes(rest)}
        className="mb-6 grid gap-8 pt-4 md:grid-cols-2 lg:mb-16"
      >
        {members.map(({ id, fields }) => {
          const member: Partial<MemberType> = {};
          for (const { key, value, reference } of fields) {
            // Only `MediaImage` references select `image`; any other type
            // leaves the avatar empty, as before.
            const image =
              reference && "image" in reference ? reference.image : undefined;
            member[key] = key === "avatar" ? image : value;
          }
          const { name, title, bio, avatar, github_url, linkedin_url, x_url } =
            member;
          return (
            <div key={id} className="items-center bg-gray-50 sm:flex">
              {avatar && (
                <Image
                  data={avatar}
                  sizes="auto"
                  className="h-auto w-full sm:h-48 sm:w-48"
                  aspectRatio="1/1"
                  width={500}
                />
              )}
              <div className="p-5">
                <h4 className="text-xl font-semibold tracking-tight">{name}</h4>
                <span className="text-gray-600">{title}</span>
                {bio && (
                  <p className="mt-3 mb-4 font-light text-gray-600">{bio}</p>
                )}
                <ul className="flex space-x-3">
                  {linkedin_url && (
                    <li>
                      <Link
                        to={linkedin_url}
                        target="_blank"
                        aria-label={`${name} on LinkedIn`}
                        className="text-gray-500 hover:text-gray-900"
                      >
                        <Icon name="linkedin-logo" className="h-6 w-6" />
                      </Link>
                    </li>
                  )}
                  {github_url && (
                    <li>
                      <Link
                        to={github_url}
                        target="_blank"
                        aria-label={`${name} on GitHub`}
                        className="text-gray-500 hover:text-gray-900"
                      >
                        <Icon name="github-logo" className="h-6 w-6" />
                      </Link>
                    </li>
                  )}
                  {x_url && (
                    <li>
                      <Link
                        to={x_url}
                        target="_blank"
                        aria-label={`${name} on X`}
                        className="text-gray-500 hover:text-gray-900"
                      >
                        <Icon name="x-logo" className="h-6 w-6" />
                      </Link>
                    </li>
                  )}
                </ul>
              </div>
            </div>
          );
        })}
      </div>
    );
  }
  if (isDesignMode && !isSelected) {
    return (
      <div
        {...elementAttributes(rest)}
        className="mb-6 grid gap-8 pt-4 md:grid-cols-2 lg:mb-16"
      >
        {["1", "2", "3", "4"].map((key) => (
          <div key={key} className="items-center bg-gray-50 sm:flex">
            <Image
              data={imageOrPlaceholder(null)}
              sizes="auto"
              className="h-auto w-full sm:h-48 sm:w-48"
              aspectRatio="1/1"
              width={500}
            />
            <div className="p-5">
              <h4 className="text-xl font-semibold tracking-tight">
                Member name
              </h4>
              <span className="text-gray-600">Job title</span>
              <p className="mt-3 font-light text-gray-600">
                Select a metaobject in the section settings to show your team.
              </p>
            </div>
          </div>
        ))}
      </div>
    );
  }
  return (
    <div {...elementAttributes(rest)}>
      <div className="p-8 text-center">No members data available</div>
    </div>
  );
}

export default TeamMembers;

export const schema = createSchema({
  type: "our-team-members",
  title: "Members",
  settings: [],
});
