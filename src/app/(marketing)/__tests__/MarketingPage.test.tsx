import { Heading } from '@/app/(marketing)/_components/heading';
import { render } from '@testing-library/react';

describe('Heading', () => {
  // Without a session the CTA is a sign-in button.
  it('with no session, showing a button asking for signing in', () => {
    const session = null;

    const header = render(<Heading session={session} />);
    expect(header.getByRole("button", { name: "Get Started — It's Free" })).toBeInTheDocument();
  });

  // With a session the CTA swaps to a navigation menu into the dashboard.
  it('with a valid session, showing navigation to route to the dashboard', () => {
    const session = {
      user: {
        id: "1",
        name: 'test',
        email: '',
      },
      expires: '',
    } as any;

    const header = render(<Heading session={session} />);
    expect(header.getByText("Enter Dashboard")).toBeInTheDocument();
  });
});
