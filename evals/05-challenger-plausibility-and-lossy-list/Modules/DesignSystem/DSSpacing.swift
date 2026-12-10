import SwiftUI

public enum DSSpacing: CGFloat, CaseIterable, Sendable {
    case xs = 4
    case s = 8
    case m = 12
    case l = 16
    case xl = 24

    public static func from(serverValue: Int32) -> DSSpacing {
        switch serverValue {
        case ...4:
            return .xs
        case 5...8:
            return .s
        case 9...12:
            return .m
        case 13...16:
            return .l
        default:
            return .xl
        }
    }
}

public extension View {
    func dsPadding(_ spacing: DSSpacing) -> some View {
        padding(spacing.rawValue)
    }

    func dsPadding(_ edges: Edge.Set, _ spacing: DSSpacing) -> some View {
        padding(edges, spacing.rawValue)
    }
}
