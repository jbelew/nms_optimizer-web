/**
 * Lazy Recharts pie chart module for user optimization statistics.
 *
 * @remarks
 * Isolated from {@link UserStatsDialog} so `recharts` is imported statically inside a
 * dedicated lazy chunk rather than dynamically importing the `recharts` barrel directly,
 * preventing Rolldown from treating `recharts/es6/index.js` as a dynamic entry.
 *
 * @see {@link UserStatsChart}
 * @see {@link ./UserStatsDialog.test.tsx Tests}
 *
 * @category Components
 */

import type { FC } from "react";
import { Cell, Pie, PieChart, ResponsiveContainer } from "recharts";

/**
 * Props for the {@link UserStatsChart} component.
 */
export interface UserStatsChartProps {
	/** Aggregated optimization counts per **Technology Category** slice. */
	chartData: { name: string; value: number }[];
	/** Fallback hex color palette for slices without a mapped **Technology Category** color. */
	COLORS: string[];
	/** Map of **Technology Category** keys to Radix theme color names. */
	techColors: Record<string, string>;
}

/**
 * Props passed to the Recharts label renderer for the pie chart.
 */
interface PieLabelRenderProps {
	/** The x-coordinate of the pie chart center. */
	cx: number;
	/** The y-coordinate of the pie chart center. */
	cy: number;
	/** The inner radius of the donut ring in pixels. */
	innerRadius: number;
	/** The bisector angle of the current slice in degrees. */
	midAngle: number;
	/** The **Technology Category** name displayed as the slice label. */
	name: string;
	/** The outer radius of the donut ring in pixels. */
	outerRadius: number;
	/** The fractional value (0–1) this slice represents of the whole. */
	percent: number;
}

/**
 * Renders an SVG slice label positioned at the midpoint of a donut segment.
 *
 * @param props - Recharts label render payload.
 *
 * @returns The SVG text element for the pie slice label.
 */
const renderPieLabel = (props: unknown) => {
	const {
		cx: cx_,
		cy: cy_,
		innerRadius: innerRadius_,
		midAngle,
		name,
		outerRadius: outerRadius_,
		percent,
	} = props as PieLabelRenderProps;

	const RADIAN = Math.PI / 180;
	const innerRadius = parseFloat(innerRadius_ as unknown as string);
	const outerRadius = parseFloat(outerRadius_ as unknown as string);
	const cx = parseFloat(cx_ as unknown as string);
	const cy = parseFloat(cy_ as unknown as string);

	const radius = innerRadius + (outerRadius - innerRadius) * 0.5;
	const x = cx + radius * Math.cos(-(midAngle ?? 0) * RADIAN);
	const y = cy + radius * Math.sin(-(midAngle ?? 0) * RADIAN);

	return (
		<text
			dominantBaseline="middle"
			fill="white"
			fontSize={14}
			fontWeight="medium"
			textAnchor="middle"
			x={x}
			y={y}
		>
			<tspan
				dy="-0.4em"
				x={x}
			>
				{name}
			</tspan>
			<tspan
				className="tabular-nums"
				dy="1.2em"
				x={x}
			>
				{percent && percent * 100 >= 6 ? `${(percent * 100).toFixed(0)}%` : ""}
			</tspan>
		</text>
	);
};

/**
 * Renders a responsive donut pie chart of user optimization statistics.
 *
 * @remarks
 * Resolves slice fill colors from the **Technology Category** theme palette, with dedicated
 * colors for the **Photonix Core Override** (`"photonix"`) and grouped `"other"` slices.
 *
 * @see {@link UserStatsChartProps}
 * @see {@link ./UserStatsDialog.test.tsx Tests}
 *
 * @component
 *
 * @category Components
 *
 * @example
 * ```tsx
 * <UserStatsChart
 *   chartData={[{ name: "pulse", value: 42 }]}
 *   COLORS={["#0088FE"]}
 *   techColors={{ pulse: "blue" }}
 * />
 * // mounts UserStatsChart
 * ```
 */
export const UserStatsChart: FC<UserStatsChartProps> = ({
	chartData,
	COLORS: palette,
	techColors,
}) => {
	const getCellFill = (entry: { name: string; value: number }, index: number) => {
		if (entry.name.toLowerCase() === "photonix") {
			return "#FF8042";
		}

		if (entry.name.toLowerCase() === "other") {
			return "gray";
		}

		if (techColors[entry.name]) {
			return `var(--${techColors[entry.name]}-track)`;
		}

		return palette[index % palette.length];
	};

	return (
		<ResponsiveContainer
			height={248}
			width="100%"
		>
			<PieChart>
				<Pie
					cx="50%"
					cy="50%"
					data={chartData}
					dataKey="value"
					innerRadius="50%"
					label={renderPieLabel}
					labelLine={false}
					outerRadius="100%"
					paddingAngle={0}
				>
					{chartData.map((entry: { name: string; value: number }, index: number) => (
						<Cell
							fill={getCellFill(entry, index)}
							key={`cell-${index}`}
							stroke="black"
							strokeWidth={1}
						/>
					))}
				</Pie>
			</PieChart>
		</ResponsiveContainer>
	);
};
