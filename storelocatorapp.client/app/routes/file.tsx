import type { ActionFunctionArgs } from "@remix-run/node";
import { authenticate } from "../shopify.server";

export const action = async ({ request }: ActionFunctionArgs) => {
  try {
    const { admin } = await authenticate.admin(request);
    const formData = await request.formData();

    const filename = formData.get("filename") as string;
    const mimeType = formData.get("filetype") as string;
    const file = formData.get("file") as File;

    if (!file || !filename || !mimeType) {
      console.error("❌ Missing file or metadata", { filename, mimeType, file });
      return Response.json({ error: "Missing file or metadata" }, { status: 400 });
    }

    // --- Staged Upload Request ---
    const mutation = `
      mutation stagedUploadsCreate($input: [StagedUploadInput!]!) {
        stagedUploadsCreate(input: $input) {
          stagedTargets {
            url
            resourceUrl
            parameters {
              name
              value
            }
          }
          userErrors {
            field
            message
          }
        }
      }
    `;

    const input = [
      { filename, mimeType, resource: "IMAGE", httpMethod: "POST" },
    ];

    console.log("🟡 Requesting staged upload for:", input);

    const stagedResult = await admin.graphql(mutation, { variables: { input } });
    const json = await stagedResult.json();

    console.log("🟢 stagedUploadsCreate response:", JSON.stringify(json, null, 2));

    const errors = json.data.stagedUploadsCreate.userErrors;
    if (errors?.length) {
      console.error("❌ Shopify userErrors:", errors);
      return Response.json({ error: errors }, { status: 400 });
    }

    const target = json.data.stagedUploadsCreate.stagedTargets?.[0];
    if (!target?.url) {
      console.error("❌ No upload target returned", json);
      return Response.json({ error: "No upload target returned" }, { status: 500 });
    }

    // --- Upload the file ---
    const uploadFormData = new FormData();
    target.parameters.forEach((p: any) => uploadFormData.append(p.name, p.value));
    uploadFormData.append("file", file);

    const uploadResponse = await fetch(target.url, {
      method: "POST",
      body: uploadFormData,
    });

    console.log("🟢 Upload response status:", uploadResponse.status);

    if (!uploadResponse.ok) {
      const text = await uploadResponse.text();
      console.error("❌ Upload failed:", text);
      return Response.json({ error: "Upload failed", details: text }, { status: 500 });
    }

    // --- Create file in Shopify ---
    const createMutation = `
      mutation fileCreate($files: [FileCreateInput!]!) {
        fileCreate(files: $files) {
          files {
            id
            alt
            preview {
              image {
                url
              }
            }
          }
          userErrors {
            field
            message
          }
        }
      }
    `;

    const fileCreateResponse = await admin.graphql(createMutation, {
      variables: {
        files: [
          {
            alt: filename,
            contentType: mimeType.includes("image") ? "IMAGE" : "FILE",
            originalSource: target.resourceUrl,
          },
        ],
      },
    });

    const createdJson = await fileCreateResponse.json();
    console.log("🟢 fileCreate result:", JSON.stringify(createdJson, null, 2));

    return Response.json({
      resourceUrl: target.resourceUrl,
      created: createdJson.data.fileCreate.files[0],
    });
  } catch (err: any) {
    console.error("💥 Internal server error:", err);
    return Response.json({ error: err.message }, { status: 500 });
  }
};
