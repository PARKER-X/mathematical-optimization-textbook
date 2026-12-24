"use client";

import dynamic from "next/dynamic";

/**
 * Everything in a chapter that runs in the browser. Each one is a file of its own that only the pages using it
 * download, so register new interactives here and never import them in MDXComponents.tsx.
 *
 * useId does not work inside them: React gives other ids in the browser than on the server when a part of the page
 * loads later. The parts in src/components/kit need no ids.
 */

export const LPFeasibleRegionViz = dynamic(() => import("./math-viz/LPFeasibleRegionViz").then((file) => file.LPFeasibleRegionViz));
export const GradientDescentViz = dynamic(() => import("./math-viz/GradientDescentViz").then((file) => file.GradientDescentViz));
export const ConvexVsNonconvexViz = dynamic(() => import("./math-viz/ConvexVsNonconvexViz").then((file) => file.ConvexVsNonconvexViz));
export const LPRelaxationBranchBoundViz = dynamic(() => import("./math-viz/LPRelaxationBranchBoundViz").then((file) => file.LPRelaxationBranchBoundViz));
export const SimplexVertexViz = dynamic(() => import("./math-viz/SimplexVertexViz").then((file) => file.SimplexVertexViz));
export const EdgeWalkViz = dynamic(() => import("./math-viz/EdgeWalkViz").then((file) => file.EdgeWalkViz));
export const StandardFormViz = dynamic(() => import("./math-viz/StandardFormViz").then((file) => file.StandardFormViz));
export const BasisPickerViz = dynamic(() => import("./math-viz/BasisPickerViz").then((file) => file.BasisPickerViz));
export const PhaseOneViz = dynamic(() => import("./math-viz/PhaseOneViz").then((file) => file.PhaseOneViz));
export const BigMViz = dynamic(() => import("./math-viz/BigMViz").then((file) => file.BigMViz));
export const BoundsMeetViz = dynamic(() => import("./math-viz/BoundsMeetViz").then((file) => file.BoundsMeetViz));
export const WriteDualViz = dynamic(() => import("./math-viz/WriteDualViz").then((file) => file.WriteDualViz));
export const KKTViz = dynamic(() => import("./math-viz/KKTViz").then((file) => file.KKTViz));
export const ConstraintBuilderLab = dynamic(() => import("./math-viz/ConstraintBuilderLab").then((file) => file.ConstraintBuilderLab));
export const BigMRelaxationGapViz = dynamic(() => import("./math-viz/BigMRelaxationGapViz").then((file) => file.BigMRelaxationGapViz));
export const CostRangeViz = dynamic(() => import("./math-viz/CostRangeViz").then((file) => file.CostRangeViz));
export const StepSearchViz = dynamic(() => import("./math-viz/StepSearchViz").then((file) => file.StepSearchViz));
export const GrowthViz = dynamic(() => import("./math-viz/GrowthViz").then((file) => file.GrowthViz));
export const FunctionShapesViz = dynamic(() => import("./math-viz/FunctionShapesViz").then((file) => file.FunctionShapesViz));
export const ColumnReachViz = dynamic(() => import("./math-viz/ColumnReachViz").then((file) => file.ColumnReachViz));
export const MatrixDirectionViz = dynamic(() => import("./math-viz/MatrixDirectionViz").then((file) => file.MatrixDirectionViz));
export const PolyhedronViz = dynamic(() => import("./math-viz/PolyhedronViz").then((file) => file.PolyhedronViz));
export const MixtureViz = dynamic(() => import("./math-viz/MixtureViz").then((file) => file.MixtureViz));
export const SurfaceModelViz = dynamic(() => import("./math-viz/SurfaceModelViz").then((file) => file.SurfaceModelViz));
export const ConvexTestsViz = dynamic(() => import("./math-viz/ConvexTestsViz").then((file) => file.ConvexTestsViz));
export const SeparationViz = dynamic(() => import("./math-viz/SeparationViz").then((file) => file.SeparationViz));
export const RoundingViz = dynamic(() => import("./math-viz/RoundingViz").then((file) => file.RoundingViz));
export const LogicViz = dynamic(() => import("./math-viz/LogicViz").then((file) => file.LogicViz));
export const ClassicModelsViz = dynamic(() => import("./math-viz/ClassicModelsViz").then((file) => file.ClassicModelsViz));
export const FormulationsViz = dynamic(() => import("./math-viz/FormulationsViz").then((file) => file.FormulationsViz));
export const SearchOrderViz = dynamic(() => import("./math-viz/SearchOrderViz").then((file) => file.SearchOrderViz));
export const CutLabViz = dynamic(() => import("./math-viz/CutLabViz").then((file) => file.CutLabViz));
export const CurveModelsViz = dynamic(() => import("./math-viz/CurveModelsViz").then((file) => file.CurveModelsViz));
export const BendViz = dynamic(() => import("./math-viz/BendViz").then((file) => file.BendViz));
export const FlatPointViz = dynamic(() => import("./math-viz/FlatPointViz").then((file) => file.FlatPointViz));
export const DescentRaceViz = dynamic(() => import("./math-viz/DescentRaceViz").then((file) => file.DescentRaceViz));
export const ForcesViz = dynamic(() => import("./math-viz/ForcesViz").then((file) => file.ForcesViz));
export const CurvatureViz = dynamic(() => import("./math-viz/CurvatureViz").then((file) => file.CurvatureViz));
export const BowlsViz = dynamic(() => import("./math-viz/BowlsViz").then((file) => file.BowlsViz));
export const BoxTableViz = dynamic(() => import("./math-viz/BoxTableViz").then((file) => file.BoxTableViz));
export const VanViz = dynamic(() => import("./math-viz/VanViz").then((file) => file.VanViz));
export const ChainViz = dynamic(() => import("./math-viz/ChainViz").then((file) => file.ChainViz));
export const MachineViz = dynamic(() => import("./math-viz/MachineViz").then((file) => file.MachineViz));
export const MixViz = dynamic(() => import("./math-viz/MixViz").then((file) => file.MixViz));
export const FrontViz = dynamic(() => import("./math-viz/FrontViz").then((file) => file.FrontViz));
export const TourViz = dynamic(() => import("./math-viz/TourViz").then((file) => file.TourViz));
export const ToolsViz = dynamic(() => import("./math-viz/ToolsViz").then((file) => file.ToolsViz));
export const FiveWaysViz = dynamic(() => import("./math-viz/FiveWaysViz").then((file) => file.FiveWaysViz));
export const StopRulesViz = dynamic(() => import("./math-viz/StopRulesViz").then((file) => file.StopRulesViz));
export const SlopeErrorViz = dynamic(() => import("./math-viz/SlopeErrorViz").then((file) => file.SlopeErrorViz));
export const DetectiveViz = dynamic(() => import("./math-viz/DetectiveViz").then((file) => file.DetectiveViz));
export const TurnsViz = dynamic(() => import("./math-viz/TurnsViz").then((file) => file.TurnsViz));
export const PatternsViz = dynamic(() => import("./math-viz/PatternsViz").then((file) => file.PatternsViz));
export const GuessViz = dynamic(() => import("./math-viz/GuessViz").then((file) => file.GuessViz));
export const FuturesViz = dynamic(() => import("./math-viz/FuturesViz").then((file) => file.FuturesViz));
export const JobOrderViz = dynamic(() => import("./math-viz/JobOrderViz").then((file) => file.JobOrderViz));
export const ShopViz = dynamic(() => import("./math-viz/ShopViz").then((file) => file.ShopViz));
export const WallsViz = dynamic(() => import("./math-viz/WallsViz").then((file) => file.WallsViz));
/** Shown by FieldMap and Advisor in ./mdx, which know the addresses of the chapters */
export const FieldMapViz = dynamic(() => import("./math-viz/FieldMapViz").then((file) => file.FieldMapViz));
export const AdvisorViz = dynamic(() => import("./math-viz/AdvisorViz").then((file) => file.AdvisorViz));
export const TryAPlanViz = dynamic(() => import("./math-viz/TryAPlanViz").then((file) => file.TryAPlanViz));
export const CutRegionViz = dynamic(() => import("./math-viz/CutRegionViz").then((file) => file.CutRegionViz));
export const SlideObjectiveViz = dynamic(() => import("./math-viz/SlideObjectiveViz").then((file) => file.SlideObjectiveViz));
export const FillInViz = dynamic(() => import("./math-viz/FillInViz").then((file) => file.FillInViz));
export const PresolveViz = dynamic(() => import("./math-viz/PresolveViz").then((file) => file.PresolveViz));
export const RestartViz = dynamic(() => import("./math-viz/RestartViz").then((file) => file.RestartViz));
export const CentralPathViz = dynamic(() => import("./math-viz/CentralPathViz").then((file) => file.CentralPathViz));
export const SensitivityRangeViz = dynamic(() => import("./math-viz/SensitivityRangeViz").then((file) => file.SensitivityRangeViz));
export const NewtonVsGradient2D = dynamic(() => import("./math-viz/NewtonVsGradient2D").then((file) => file.NewtonVsGradient2D));
export const LittlesLawViz = dynamic(() => import("./math-viz/LittlesLawViz").then((file) => file.LittlesLawViz));
export const LiveQueueViz = dynamic(() => import("./math-viz/LiveQueueViz").then((file) => file.LiveQueueViz));
export const StaffingViz = dynamic(() => import("./math-viz/StaffingViz").then((file) => file.StaffingViz));
export const NetworkMinCostFlowViz = dynamic(() => import("./math-viz/NetworkMinCostFlowViz").then((file) => file.NetworkMinCostFlowViz));
export const PushFlowViz = dynamic(() => import("./math-viz/PushFlowViz").then((file) => file.PushFlowViz));

export const PortfolioCase = dynamic(() => import("./interactive/cases/PortfolioCase").then((file) => file.PortfolioCase));
export const AdBudgetCase = dynamic(() => import("./interactive/cases/AdBudgetCase").then((file) => file.AdBudgetCase));

export const ProjectExplorer = dynamic(() => import("./interactive/ProjectExplorer").then((file) => file.ProjectExplorer));
export const SolverGraphSection = dynamic(() => import("./interactive/SolverGraphSection").then((file) => file.SolverGraphSection));
export const FastApiConsoleSection = dynamic(() => import("./interactive/FastApiConsoleSection").then((file) => file.FastApiConsoleSection));
export const DataFlowMatrixSection = dynamic(() => import("./interactive/DataFlowMatrixSection").then((file) => file.DataFlowMatrixSection));
export const TwelveLessonCourse = dynamic(() => import("./interactive/TwelveLessonCourse").then((file) => file.TwelveLessonCourse));

export const FollowJobViz = dynamic(() => import("./service/FollowJobViz").then((file) => file.FollowJobViz));
export const RushViz = dynamic(() => import("./service/RushViz").then((file) => file.RushViz));
export const LiveLabSimulator = dynamic(() => import("./interactive/LiveLabSimulator").then((file) => file.LiveLabSimulator));

/** Shown by CutOptCourse in ./mdx, which reads the files of the product when the site is built */
export const CutOptLessons = dynamic(() => import("./interactive/CutOptLessons").then((file) => file.CutOptLessons));

/** Shown by CutOptScreen in ./mdx, which plans the first order when the site is built */
export const CutOptApp = dynamic(() => import("./service/CutOptApp").then((file) => file.CutOptApp));

/** Shown by the parts of a case study in ./mdx/CaseStudy.tsx */
export const Sorter = dynamic(() => import("./case-study/Sorter").then((file) => file.Sorter));
export const ModelTest = dynamic(() => import("./case-study/ModelTest").then((file) => file.ModelTest));
export const PlanByHand = dynamic(() => import("./case-study/PlanByHand").then((file) => file.PlanByHand));
export const Challenges = dynamic(() => import("./case-study/Challenges").then((file) => file.Challenges));
export const RouteMap = dynamic(() => import("./case-study/RouteMap").then((file) => file.RouteMap));

/** Shown by SolverLab in ./mdx, which solves the first model when the site is built */
export const SolverView = dynamic(() => import("./interactive/SolverView").then((file) => file.SolverView));
/** Shown by PythonCode in ./mdx for listings that also run in a browser */
export const PythonCell = dynamic(() => import("./mdx/PythonCell").then((file) => file.PythonCell));

export const AnnotatedCodeExplorer = dynamic(() => import("./mdx/AnnotatedCodeExplorer").then((file) => file.AnnotatedCodeExplorer));
export const QuickCheck = dynamic(() => import("./mdx/QuickCheck").then((file) => file.QuickCheck));
export const NumericCheck = dynamic(() => import("./mdx/NumericCheck").then((file) => file.NumericCheck));
export const ExpandableSolution = dynamic(() => import("./mdx/ExpandableSolution").then((file) => file.ExpandableSolution));
