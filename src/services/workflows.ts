type Client = { id: string; email: string };
type OnboardingServices = {
  createClient: (client: Client) => Promise<unknown>;
  sendWelcomeEmail: (email: string) => Promise<unknown>;
  createProject: (id: string) => Promise<unknown>;
};

export async function onboardClient(
  clientData: Client,
  { createClient, sendWelcomeEmail, createProject }: OnboardingServices,
) {
  await createClient(clientData);
  await sendWelcomeEmail(clientData.email);
  await createProject(clientData.id);
}
