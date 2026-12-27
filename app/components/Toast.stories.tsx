import type { Meta, StoryObj } from "@storybook/react-vite";
import { ToastView } from "./Toast";

const meta = { title: "Components/Toast", component: ToastView, args: { text: "Link copied" } } satisfies Meta<typeof ToastView>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const OneLine: Story = { args: { text: "Copied" } };
